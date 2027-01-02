// [文件说明] 菜品查询、表单整理、关联保存与上下架业务
import { query, queryOne, withTransaction } from '../config/db.js'
import { ApiError, escapeLike, paginationFromQuery, toBool, toQueryList } from '../utils/http.js'
import { materialsArray, integer, stringArray, text } from '../utils/validate.js'
import { resolveDictionaryById, resolveDictionaryByName } from './dictionaryService.js'

// 默认菜品图标地址
export const DEFAULT_DISH_ICON = '/icons/1f37d.svg'

// 校验并返回菜品图标地址
function normalizeIcon(icon) {
  const value = String(icon || '').trim()
  if (!value) return DEFAULT_DISH_ICON
  if (!/^\/icons\/[A-Za-z0-9_-]+\.svg$/.test(value)) throw new ApiError(400, '菜品图标不正确')
  return value
}

// 校验并返回菜品图片地址
function normalizeImageUrl(imageUrl) {
  const value = String(imageUrl || '').trim()
  if (!value) return ''
  if (value.length > 255) throw new ApiError(400, '图片地址不能超过 255 个字符')
  if (!/^(\/uploads\/|https?:\/\/)/.test(value)) throw new ApiError(400, '图片地址请填写 /uploads/ 开头的路径或完整 http(s) 链接')
  return value
}

// 为菜品补充场景、食材、步骤和小贴士
async function hydrateDishes(rows) {
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  const marks = ids.map(() => '?').join(',')
  const [sceneRows, materialRows, stepRows, tipRows] = await Promise.all([
    query(`SELECT ds.dish_id, di.name FROM dish_scene ds JOIN dictionary_item di ON di.id = ds.dictionary_item_id WHERE ds.dish_id IN (${marks}) ORDER BY di.sort_no, di.id`, ids),
    query(`SELECT dish_id, name, amount FROM dish_material WHERE dish_id IN (${marks}) ORDER BY sort_no, id`, ids),
    query(`SELECT dish_id, content FROM dish_step WHERE dish_id IN (${marks}) ORDER BY step_no, id`, ids),
    query(`SELECT dish_id, content FROM dish_tip WHERE dish_id IN (${marks}) ORDER BY tip_no, id`, ids)
  ])
  const by = (list) => list.reduce((m, r) => ((m[r.dish_id] ||= []).push(r), m), {})
  const s = by(sceneRows), m = by(materialRows), st = by(stepRows), tp = by(tipRows)
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    icon: r.icon || DEFAULT_DISH_ICON,
    imageUrl: r.image_url || '',
    flavorId: r.flavor_id,
    flavor: r.flavor_name || '',
    kcal: r.kcal,
    minutes: r.minutes,
    time: `约${r.minutes}分钟`,
    isOnShelf: Boolean(r.is_on_shelf),
    status: r.is_on_shelf ? 'on' : 'off',
    sourceSubmissionId: r.source_submission_id,
    scenes: (s[r.id] || []).map((x) => x.name),
    materialItems: (m[r.id] || []).map((x) => ({ name: x.name, amount: x.amount || '' })),
    materials: (m[r.id] || []).map((x) => `${x.name} ${x.amount || ''}`.trim()),
    steps: (st[r.id] || []).map((x) => x.content),
    tips: (tp[r.id] || []).map((x) => x.content),
    createdAt: r.created_at,
    updatedAt: r.updated_at
  }))
}

// 菜品查询的公共 SELECT 语句
const BASE_SELECT = `SELECT d.*, f.name AS flavor_name FROM dish d JOIN dictionary_item f ON f.id = d.flavor_id`

// 解析菜品查询参数
export function parseDishFilters(q = {}) {
  return {
    keyword: String(q.keyword ?? q.search ?? '').trim(),
    flavor: String(q.flavor ?? '').trim(),
    flavorId: q.flavorId ? Number(q.flavorId) : null,
    scenes: toQueryList(q.scenes ?? q.scene),
    onShelf: toBool(q.onShelf ?? q.on_shelf),
    page: q.page,
    pageSize: q.pageSize
  }
}

// 根据筛选条件拼 SQL WHERE
function buildWhere(filters, { publicOnly } = {}) {
  const where = ['1=1']
  const params = []
  if (publicOnly) where.push('d.is_on_shelf = 1')
  else if (filters.onShelf !== undefined) { where.push('d.is_on_shelf = ?'); params.push(filters.onShelf ? 1 : 0) }
  if (filters.flavorId) { where.push('d.flavor_id = ?'); params.push(filters.flavorId) }
  if (filters.flavor) { where.push('f.name = ?'); params.push(filters.flavor) }
  if (filters.scenes.length) {
    where.push(`EXISTS (SELECT 1 FROM dish_scene ds JOIN dictionary_item si ON si.id = ds.dictionary_item_id WHERE ds.dish_id = d.id AND si.name IN (${filters.scenes.map(() => '?').join(',')}))`)
    params.push(...filters.scenes)
  }
  if (filters.keyword) {
    const like = `%${escapeLike(filters.keyword)}%`
    where.push(`(d.name LIKE ? OR f.name LIKE ? OR EXISTS (SELECT 1 FROM dish_material dm WHERE dm.dish_id = d.id AND dm.name LIKE ?) OR EXISTS (SELECT 1 FROM dish_scene ds JOIN dictionary_item si ON si.id = ds.dictionary_item_id WHERE ds.dish_id = d.id AND si.name LIKE ?))`)
    params.push(like, like, like, like)
  }
  return { sql: where.join(' AND '), params }
}

// 分页查询菜品列表
export async function listDishes(filters = {}, { publicOnly = true, defaultPageSize = 12 } = {}) {
  const norm = { ...parseDishFilters({}), ...filters, scenes: filters.scenes || [] }
  const { page, pageSize, offset } = paginationFromQuery({ page: norm.page, pageSize: norm.pageSize }, { defaultPageSize, maxPageSize: 100 })
  const where = buildWhere(norm, { publicOnly })
  const [countRow, rows] = await Promise.all([
    queryOne(`SELECT COUNT(*) AS total FROM dish d JOIN dictionary_item f ON f.id = d.flavor_id WHERE ${where.sql}`, where.params),
    query(`${BASE_SELECT} WHERE ${where.sql} ORDER BY d.created_at DESC, d.id DESC LIMIT ? OFFSET ?`, [...where.params, pageSize, offset])
  ])
  return { items: await hydrateDishes(rows), total: countRow.total, page, pageSize }
}

// 按编号查询单个菜品
export async function getDishById(id, { publicOnly = true } = {}) {
  const where = publicOnly ? ' AND d.is_on_shelf = 1' : ''
  const row = await queryOne(`${BASE_SELECT} WHERE d.id = ?${where} LIMIT 1`, [id])
  if (!row) throw new ApiError(404, publicOnly ? '菜品不存在或已下架' : '菜品不存在')
  return (await hydrateDishes([row]))[0]
}

// 按编号列表批量查询菜品
export async function getDishesByIds(ids, { publicOnly = true } = {}) {
  const list = [...new Set((ids || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))]
  if (!list.length) return []
  const marks = list.map(() => '?').join(',')
  const rows = await query(`${BASE_SELECT} WHERE d.id IN (${marks})${publicOnly ? ' AND d.is_on_shelf = 1' : ''}`, list)
  const items = await hydrateDishes(rows)
  const map = new Map(items.map((x) => [x.id, x]))
  return list.map((id) => map.get(id)).filter(Boolean)
}

// 后台菜品列表（支持分页筛选）
export async function listDishesForAdmin(filters = {}) {
  return listDishes(filters, { publicOnly: false, defaultPageSize: 8 })
}

// 校验并整理菜品提交数据
async function prepareDishPayload(payload = {}) {
  const name = text(payload.name, '菜品名称', { max: 20 })
  const flavorRow = payload.flavorId
    ? await resolveDictionaryById('flavors', payload.flavorId, '口味')
    : await resolveDictionaryByName('flavors', payload.flavor, '口味')
  const icon = normalizeIcon(payload.icon)
  const imageUrl = normalizeImageUrl(payload.imageUrl ?? payload.image_url)
  const kcal = integer(payload.kcal, '热量', { min: 0, max: 5000 })
  const minutes = integer(payload.minutes, '耗时', { min: 1, max: 1440 })
  const scenes = stringArray(payload.scenes, '适用场景', { minItems: 1, maxItems: 20, maxLength: 20 })
  const sceneRows = []
  for (const name of scenes) sceneRows.push(await resolveDictionaryByName('scenes', name, '适用场景'))
  const materials = materialsArray(payload.materials, '所需食材', { minItems: 1, maxItems: 50 })
  const steps = stringArray(payload.steps, '烹饪步骤', { minItems: 1, maxItems: 50, maxLength: 500 })
  const tips = stringArray(payload.tips ?? [], '小贴士', { minItems: 0, maxItems: 20, maxLength: 300 })
  const isOnShelf = payload.isOnShelf === undefined ? true : Boolean(payload.isOnShelf)
  return { name, icon, image_url: imageUrl, flavor_id: flavorRow.id, kcal, minutes, is_on_shelf: isOnShelf ? 1 : 0, scenes: sceneRows.map((r) => r.id), materials, steps, tips }
}

// 重建菜品场景、食材、步骤、小贴士关联
async function replaceDishRelations(conn, dishId, data) {
  for (const table of ['dish_scene', 'dish_material', 'dish_step', 'dish_tip']) await conn.query(`DELETE FROM ${table} WHERE dish_id = ?`, [dishId])
  for (const sceneId of data.scenes) await conn.query('INSERT INTO dish_scene (dish_id, dictionary_item_id) VALUES (?, ?)', [dishId, sceneId])
  for (let i = 0; i < data.materials.length; i++) await conn.query('INSERT INTO dish_material (dish_id, name, amount, sort_no) VALUES (?, ?, ?, ?)', [dishId, data.materials[i].name, data.materials[i].amount || '', i + 1])
  for (let i = 0; i < data.steps.length; i++) await conn.query('INSERT INTO dish_step (dish_id, step_no, content) VALUES (?, ?, ?)', [dishId, i + 1, data.steps[i]])
  for (let i = 0; i < data.tips.length; i++) await conn.query('INSERT INTO dish_tip (dish_id, tip_no, content) VALUES (?, ?, ?)', [dishId, i + 1, data.tips[i]])
}

// 新增菜品及其关联数据
export async function createDish(payload = {}) {
  const data = await prepareDishPayload(payload)
  const dup = await queryOne('SELECT id FROM dish WHERE name = ? LIMIT 1', [data.name])
  if (dup) throw new ApiError(409, `菜品「${data.name}」已存在`)
  const id = await withTransaction(async (conn) => {
    const [r] = await conn.query('INSERT INTO dish (name, icon, image_url, flavor_id, kcal, minutes, is_on_shelf) VALUES (?, ?, ?, ?, ?, ?, ?)', [data.name, data.icon, data.image_url, data.flavor_id, data.kcal, data.minutes, data.is_on_shelf])
    await replaceDishRelations(conn, r.insertId, data)
    return r.insertId
  })
  return getDishById(id, { publicOnly: false })
}

// 更新菜品及其关联数据
export async function updateDish(id, payload = {}) {
  const existing = await getDishById(id, { publicOnly: false })
  const merged = { name: existing.name, icon: existing.icon, imageUrl: existing.imageUrl, flavor: existing.flavor, kcal: existing.kcal, minutes: existing.minutes, scenes: existing.scenes, materials: existing.materialItems, steps: existing.steps, tips: existing.tips, isOnShelf: existing.isOnShelf, ...payload }
  const data = await prepareDishPayload(merged)
  const dup = await queryOne('SELECT id FROM dish WHERE name = ? AND id <> ? LIMIT 1', [data.name, id])
  if (dup) throw new ApiError(409, `菜品「${data.name}」已存在`)
  await withTransaction(async (conn) => {
    await conn.query('UPDATE dish SET name = ?, icon = ?, image_url = ?, flavor_id = ?, kcal = ?, minutes = ?, is_on_shelf = ? WHERE id = ?', [data.name, data.icon, data.image_url, data.flavor_id, data.kcal, data.minutes, data.is_on_shelf, id])
    await replaceDishRelations(conn, id, data)
  })
  return getDishById(id, { publicOnly: false })
}

// 设置菜品上架或下架
export async function setDishShelfStatus(id, payload = {}) {
  const on = payload.isOnShelf === undefined ? payload.status === 'on' || payload.status === '1' || payload.status === 1 || payload.status === true : Boolean(payload.isOnShelf)
  const exists = await queryOne('SELECT id FROM dish WHERE id = ? LIMIT 1', [id])
  if (!exists) throw new ApiError(404, '菜品不存在')
  await query('UPDATE dish SET is_on_shelf = ? WHERE id = ?', [on ? 1 : 0, id])
  return getDishById(id, { publicOnly: false })
}

// 删除菜品
export async function deleteDish(id) {
  const exists = await queryOne('SELECT id FROM dish WHERE id = ? LIMIT 1', [id])
  if (!exists) throw new ApiError(404, '菜品不存在')
  await query('DELETE FROM dish WHERE id = ?', [id])
  return { message: '菜品已删除' }
}

export { hydrateDishes, replaceDishRelations, normalizeIcon, normalizeImageUrl }
