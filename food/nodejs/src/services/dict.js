// [文件说明] 字典查询、引用校验及后台增改删业务
import { query, queryOne, withTransaction } from '../config/db.js'
import { ApiError, escapeLike } from '../utils/http.js'
import { toDictionaryItem } from '../utils/mappers.js'
import { DIM_KEYS, DIM_LABEL, normalizeDimension } from '../utils/dictionary.js'
import { integer, text } from '../utils/validate.js'

// 校验字典维度只能是口味或场景
function assertDimension(raw) {
  try {
    return normalizeDimension(raw || 'flavors')
  } catch {
    throw new ApiError(400, '字典分类只能是口味或场景')
  }
}

// 把字典项按口味/场景分组
function groupedFrom(items) {
  const grouped = { flavors: [], scenes: [] }
  for (const item of items) grouped[item.dimension].push(item)
  return grouped
}

// 查询前台使用的字典分组
export async function listApprovedGrouped() {
  const rows = await query('SELECT * FROM dictionary_item ORDER BY dim, sort_no ASC, id ASC')
  return groupedFrom(rows.map(toDictionaryItem))
}

// 后台按维度/关键词查询字典
export async function listAdminDictionaries({ dimension, keyword } = {}) {
  let sql = 'SELECT * FROM dictionary_item WHERE 1=1'
  const params = []
  if (dimension) {
    sql += ' AND dim = ?'
    params.push(assertDimension(dimension))
  }
  if (keyword) {
    sql += ' AND (name LIKE ? OR description LIKE ?)'
    const like = `%${escapeLike(String(keyword).trim())}%`
    params.push(like, like)
  }
  sql += ' ORDER BY dim, sort_no ASC, id ASC'
  const rows = await query(sql, params)
  return { items: rows.map(toDictionaryItem), total: rows.length }
}

// 后台新增字典项
export async function adminCreateDictionaryItem(payload = {}) {
  const dim = assertDimension(payload.dimension || payload.dim)
  const name = text(payload.name, '字典名称', { max: 20 })
  const description = text(payload.description ?? '', '说明', { max: 100, required: false, defaultValue: '' })
  const sort = integer(payload.sort ?? 0, '排序', { required: false, defaultValue: 0, min: 0, max: 999 })
  const dup = await queryOne('SELECT id FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1', [dim, name])
  if (dup) throw new ApiError(409, `${DIM_LABEL[dim]}「${name}」已存在`)
  const result = await query('INSERT INTO dictionary_item (dim, name, description, sort_no) VALUES (?, ?, ?, ?)', [dim, name, description, sort])
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [result.insertId])
  return toDictionaryItem(row)
}

// 后台修改字典项
export async function adminUpdateDictionaryItem(id, payload = {}) {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '字典项不存在')
  const name = text(payload.name ?? row.name, '字典名称', { max: 20 })
  const description = text(payload.description ?? row.description ?? '', '说明', { max: 100, required: false, defaultValue: '' })
  const sort = integer(payload.sort ?? row.sort_no ?? 0, '排序', { required: false, defaultValue: row.sort_no, min: 0, max: 999 })
  if (name !== row.name) {
    const dup = await queryOne('SELECT id FROM dictionary_item WHERE dim = ? AND name = ? AND id <> ? LIMIT 1', [row.dim, name, id])
    if (dup) throw new ApiError(409, `${DIM_LABEL[row.dim]}「${name}」已存在`)
  }
  await query('UPDATE dictionary_item SET name = ?, description = ?, sort_no = ? WHERE id = ?', [name, description, sort, id])
  const updated = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  return toDictionaryItem(updated)
}

// 查询使用该字典项的菜品
async function queryAssociatedDishes(dim, id) {
  if (dim === 'flavors') {
    return query('SELECT id, name FROM dish WHERE flavor_id = ? ORDER BY id LIMIT 100', [id])
  }
  return query(
    `SELECT d.id, d.name FROM dish d JOIN dish_scene ds ON ds.dish_id = d.id
     WHERE ds.dictionary_item_id = ? ORDER BY d.id LIMIT 100`,
    [id]
  )
}

// 返回字典项及其关联菜品
export async function listDictionaryAssociatedDishes(id) {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '字典项不存在')
  return { item: toDictionaryItem(row), dishes: await queryAssociatedDishes(row.dim, id) }
}

// 删除未被菜品使用的字典项
export async function adminDeleteDictionaryItem(id) {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '字典项不存在')
  const dishes = await queryAssociatedDishes(row.dim, id)
  if (dishes.length) {
    throw new ApiError(409, `该${DIM_LABEL[row.dim]}正被 ${dishes.length} 道菜品使用，请先调整或删除这些菜品`)
  }
  await query('DELETE FROM dictionary_item WHERE id = ?', [id])
  return { message: '字典项已删除' }
}

// 按编号查找并校验字典项
export async function resolveDictionaryById(dimKey, id, label = DIM_LABEL[dimKey] || '字典项') {
  const dim = assertDimension(dimKey)
  const numericId = integer(id, label, { min: 1 })
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? AND dim = ? LIMIT 1', [numericId, dim])
  if (!row) throw new ApiError(400, `${label}不存在，请重新选择`)
  return row
}

// 按名称查找并校验字典项
export async function resolveDictionaryByName(dimKey, name, label = DIM_LABEL[dimKey] || '字典项') {
  const dim = assertDimension(dimKey)
  const value = text(name, label, { max: 20 })
  const row = await queryOne('SELECT * FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1', [dim, value])
  if (!row) throw new ApiError(400, `${label}「${value}」不存在，请重新选择`)
  return row
}

// 事务中按编号校验字典项
export async function resolveDictionaryByIdTx(conn, dimKey, id, label) {
  const dim = assertDimension(dimKey)
  const numericId = integer(id, label, { min: 1 })
  const [rows] = await conn.query('SELECT * FROM dictionary_item WHERE id = ? AND dim = ? LIMIT 1', [numericId, dim])
  if (!rows[0]) throw new ApiError(400, `${label}不存在，请重新选择`)
  return rows[0]
}

// 事务中按名称校验字典项
export async function resolveDictionaryByNameTx(conn, dimKey, name, label) {
  const dim = assertDimension(dimKey)
  const value = text(name, label, { max: 20 })
  const [rows] = await conn.query('SELECT * FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1', [dim, value])
  if (!rows[0]) throw new ApiError(400, `${label}「${value}」不存在，请重新选择`)
  return rows[0]
}
