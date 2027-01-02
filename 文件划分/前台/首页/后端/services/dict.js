// 标签业务：口味和场景的查询、校验及增删改
import { query, queryOne } from '../config/db.js'
import { ApiError } from '../utils/response.js'
import { escapeLike } from '../utils/query.js'
import { toDictItem } from '../utils/mapper.js'
import { DIM_LABEL, normalizeDim } from '../utils/dict.js'
import { integer, text } from '../utils/validate.js'

// 校验分类只能是 flavors 或 scenes
function assertDim(raw) {
  try {
    return normalizeDim(raw || 'flavors')
  } catch {
    throw new ApiError(400, '标签分类只能是口味或场景')
  }
}

// 前台使用：按口味、场景分组
export async function listPublic() {
  const rows = await query('SELECT * FROM dictionary_item ORDER BY dim, sort_no ASC, id ASC')
  const grouped = { flavors: [], scenes: [] }
  for (const row of rows) {
    const item = toDictItem(row)
    grouped[item.dimension].push(item)
  }
  return grouped
}

// 后台使用：按分类和关键词查询
export async function listAdmin({ dimension, keyword } = {}) {
  const where = []
  const params = []

  if (dimension) {
    where.push('dim = ?')
    params.push(assertDim(dimension))
  }
  if (keyword) {
    const like = `%${escapeLike(String(keyword).trim())}%`
    where.push('(name LIKE ? OR description LIKE ?)')
    params.push(like, like)
  }

  const sql = `SELECT * FROM dictionary_item
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY dim, sort_no ASC, id ASC`
  const rows = await query(sql, params)
  return { items: rows.map(toDictItem), total: rows.length }
}

// 新增标签
export async function createItem(payload = {}) {
  const dim = assertDim(payload.dimension || payload.dim)
  const name = text(payload.name, '标签名称', { max: 20 })
  const description = text(payload.description ?? '', '说明', { max: 100, required: false, defaultValue: '' })
  const sort = integer(payload.sort ?? 0, '排序', { required: false, defaultValue: 0, min: 0, max: 999 })

  const dup = await queryOne('SELECT id FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1', [dim, name])
  if (dup) throw new ApiError(409, `${DIM_LABEL[dim]}「${name}」已存在`)

  const result = await query(
    'INSERT INTO dictionary_item (dim, name, description, sort_no) VALUES (?, ?, ?, ?)',
    [dim, name, description, sort]
  )
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [result.insertId])
  return toDictItem(row)
}

// 修改标签
export async function updateItem(id, payload = {}) {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '标签不存在')

  const name = text(payload.name ?? row.name, '标签名称', { max: 20 })
  const description = text(payload.description ?? row.description ?? '', '说明', {
    max: 100,
    required: false,
    defaultValue: ''
  })
  const sort = integer(payload.sort ?? row.sort_no ?? 0, '排序', {
    required: false,
    defaultValue: row.sort_no,
    min: 0,
    max: 999
  })

  if (name !== row.name) {
    const dup = await queryOne(
      'SELECT id FROM dictionary_item WHERE dim = ? AND name = ? AND id <> ? LIMIT 1',
      [row.dim, name, id]
    )
    if (dup) throw new ApiError(409, `${DIM_LABEL[row.dim]}「${name}」已存在`)
  }

  await query('UPDATE dictionary_item SET name = ?, description = ?, sort_no = ? WHERE id = ?', [
    name,
    description,
    sort,
    id
  ])
  const updated = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  return toDictItem(updated)
}

// 查询使用某个标签的菜品
async function queryDishesByTag(dim, id) {
  if (dim === 'flavors') {
    return query('SELECT id, name FROM dish WHERE flavor_id = ? ORDER BY id LIMIT 100', [id])
  }
  return query(
    `SELECT d.id, d.name FROM dish d
     JOIN dish_scene ds ON ds.dish_id = d.id
     WHERE ds.dictionary_item_id = ? ORDER BY d.id LIMIT 100`,
    [id]
  )
}

// 查询标签及其关联的菜品
export async function relatedDishes(id) {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '标签不存在')
  return { item: toDictItem(row), dishes: await queryDishesByTag(row.dim, id) }
}

// 删除标签：有菜品在用时不允许删除
export async function removeItem(id) {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '标签不存在')

  const dishes = await queryDishesByTag(row.dim, id)
  if (dishes.length) {
    throw new ApiError(409, `该${DIM_LABEL[row.dim]}正被 ${dishes.length} 道菜品使用，请先调整或删除这些菜品`)
  }

  await query('DELETE FROM dictionary_item WHERE id = ?', [id])
  return { message: '标签已删除' }
}

// 按编号查找标签（新增或修改菜品时使用）
export async function findById(dimKey, id, label = DIM_LABEL[dimKey] || '标签') {
  const dim = assertDim(dimKey)
  const numericId = integer(id, label, { min: 1 })
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? AND dim = ? LIMIT 1', [
    numericId,
    dim
  ])
  if (!row) throw new ApiError(400, `${label}不存在，请重新选择`)
  return row
}

// 按名称查找标签
export async function findByName(dimKey, name, label = DIM_LABEL[dimKey] || '标签') {
  const dim = assertDim(dimKey)
  const value = text(name, label, { max: 20 })
  const row = await queryOne('SELECT * FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1', [
    dim,
    value
  ])
  if (!row) throw new ApiError(400, `${label}「${value}」不存在，请重新选择`)
  return row
}

// 在事务连接中按名称查找标签（审核食谱时使用）
export async function findByNameTx(conn, dimKey, name, label) {
  const dim = assertDim(dimKey)
  const value = text(name, label, { max: 20 })
  const [rows] = await conn.query('SELECT * FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1', [
    dim,
    value
  ])
  if (!rows[0]) throw new ApiError(400, `${label}「${value}」不存在，请重新选择`)
  return rows[0]
}
