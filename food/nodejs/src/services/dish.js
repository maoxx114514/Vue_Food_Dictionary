// 菜品业务：查询、筛选、新增、修改、上下架和删除
import { query, queryOne, withTransaction } from '../config/db.js'
import { ApiError } from '../utils/response.js'
import { escapeLike, paginationFromQuery, toBool, toQueryList } from '../utils/query.js'
import { integer, materialsArray, stringArray, text } from '../utils/validate.js'
import { findById, findByName } from './dict.js'

export const DEFAULT_DISH_ICON = '/icons/1f37d.svg'

// 菜品图标只能是本地 /icons/ 目录下的 svg
export function normalizeIcon(icon) {
  const value = String(icon || '').trim()
  if (!value) return DEFAULT_DISH_ICON
  if (!/^\/icons\/[A-Za-z0-9_-]+\.svg$/.test(value)) throw new ApiError(400, '菜品图标不正确')
  return value
}

// 菜品图片可以为空，或者使用 /uploads/ 路径、http(s) 地址
export function normalizeImageUrl(imageUrl) {
  const value = String(imageUrl || '').trim()
  if (!value) return ''
  if (value.length > 255) throw new ApiError(400, '图片地址不能超过 255 个字符')
  if (!/^(\/uploads\/|https?:\/\/)/.test(value)) {
    throw new ApiError(400, '图片地址请填写 /uploads/ 开头的路径或完整 http(s) 链接')
  }
  return value
}

// 给菜品补上场景、食材、步骤和小贴士
async function fillDishDetails(rows) {
  if (!rows.length) return []
  const ids = rows.map((row) => row.id)
  const marks = ids.map(() => '?').join(',')

  const [sceneRows, materialRows, stepRows, tipRows] = await Promise.all([
    query(
      `SELECT ds.dish_id, di.name
       FROM dish_scene ds
       JOIN dictionary_item di ON di.id = ds.dictionary_item_id
       WHERE ds.dish_id IN (${marks})
       ORDER BY di.sort_no, di.id`,
      ids
    ),
    query(
      `SELECT dish_id, name, amount FROM dish_material
       WHERE dish_id IN (${marks}) ORDER BY sort_no, id`,
      ids
    ),
    query(
      `SELECT dish_id, content FROM dish_step
       WHERE dish_id IN (${marks}) ORDER BY step_no, id`,
      ids
    ),
    query(
      `SELECT dish_id, content FROM dish_tip
       WHERE dish_id IN (${marks}) ORDER BY tip_no, id`,
      ids
    )
  ])

  // 把关联数据按菜品编号分组
  const group = (list) => list.reduce((map, row) => {
    ;(map[row.dish_id] ||= []).push(row)
    return map
  }, {})
  const scenes = group(sceneRows)
  const materials = group(materialRows)
  const steps = group(stepRows)
  const tips = group(tipRows)

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    icon: row.icon || DEFAULT_DISH_ICON,
    imageUrl: row.image_url || '',
    flavorId: row.flavor_id,
    flavor: row.flavor_name || '',
    kcal: row.kcal,
    minutes: row.minutes,
    time: `约${row.minutes}分钟`,
    isOnShelf: Boolean(row.is_on_shelf),
    status: row.is_on_shelf ? 'on' : 'off',
    sourceSubmissionId: row.source_submission_id,
    scenes: (scenes[row.id] || []).map((item) => item.name),
    materialItems: (materials[row.id] || []).map((item) => ({ name: item.name, amount: item.amount || '' })),
    materials: (materials[row.id] || []).map((item) => `${item.name} ${item.amount || ''}`.trim()),
    steps: (steps[row.id] || []).map((item) => item.content),
    tips: (tips[row.id] || []).map((item) => item.content),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }))
}

// 查询菜品时共用的 SELECT
const BASE_SELECT = `SELECT d.*, f.name AS flavor_name
  FROM dish d JOIN dictionary_item f ON f.id = d.flavor_id`

// 整理前端传来的筛选参数
export function parseFilters(q = {}) {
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

// 根据筛选条件拼接 WHERE 语句
function buildWhere(filters, { publicOnly } = {}) {
  const where = ['1=1']
  const params = []

  if (publicOnly) {
    where.push('d.is_on_shelf = 1')
  } else if (filters.onShelf !== undefined) {
    where.push('d.is_on_shelf = ?')
    params.push(filters.onShelf ? 1 : 0)
  }
  if (filters.flavorId) {
    where.push('d.flavor_id = ?')
    params.push(filters.flavorId)
  }
  if (filters.flavor) {
    where.push('f.name = ?')
    params.push(filters.flavor)
  }
  if (filters.scenes.length) {
    where.push(
      `EXISTS (
         SELECT 1 FROM dish_scene ds
         JOIN dictionary_item si ON si.id = ds.dictionary_item_id
         WHERE ds.dish_id = d.id AND si.name IN (${filters.scenes.map(() => '?').join(',')})
       )`
    )
    params.push(...filters.scenes)
  }
  if (filters.keyword) {
    const like = `%${escapeLike(filters.keyword)}%`
    where.push(
      `(d.name LIKE ?
        OR f.name LIKE ?
        OR EXISTS (SELECT 1 FROM dish_material dm WHERE dm.dish_id = d.id AND dm.name LIKE ?)
        OR EXISTS (
          SELECT 1 FROM dish_scene ds
          JOIN dictionary_item si ON si.id = ds.dictionary_item_id
          WHERE ds.dish_id = d.id AND si.name LIKE ?
        ))`
    )
    params.push(like, like, like, like)
  }

  return { sql: where.join(' AND '), params }
}

// 分页查询菜品列表
export async function listDishes(filters = {}, { publicOnly = true, defaultPageSize = 12 } = {}) {
  const norm = { ...parseFilters({}), ...filters, scenes: filters.scenes || [] }
  const { page, pageSize, offset } = paginationFromQuery(
    { page: norm.page, pageSize: norm.pageSize },
    { defaultPageSize, maxPageSize: 100 }
  )
  const where = buildWhere(norm, { publicOnly })
  const [countRow, rows] = await Promise.all([
    queryOne(
      `SELECT COUNT(*) AS total FROM dish d
       JOIN dictionary_item f ON f.id = d.flavor_id
       WHERE ${where.sql}`,
      where.params
    ),
    query(
      `${BASE_SELECT} WHERE ${where.sql}
       ORDER BY d.created_at DESC, d.id DESC LIMIT ? OFFSET ?`,
      [...where.params, pageSize, offset]
    )
  ])
  return { items: await fillDishDetails(rows), total: countRow.total, page, pageSize }
}

// 查询单个菜品
export async function getDish(id, { publicOnly = true } = {}) {
  const where = publicOnly ? ' AND d.is_on_shelf = 1' : ''
  const row = await queryOne(`${BASE_SELECT} WHERE d.id = ?${where} LIMIT 1`, [id])
  if (!row) throw new ApiError(404, publicOnly ? '菜品不存在或已下架' : '菜品不存在')
  return (await fillDishDetails([row]))[0]
}

// 按编号批量查询菜品，用于点赞、收藏和浏览记录
export async function getDishes(ids, { publicOnly = true } = {}) {
  const list = [...new Set((ids || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))]
  if (!list.length) return []

  const marks = list.map(() => '?').join(',')
  const rows = await query(
    `${BASE_SELECT} WHERE d.id IN (${marks})${publicOnly ? ' AND d.is_on_shelf = 1' : ''}`,
    list
  )
  const items = await fillDishDetails(rows)
  const map = new Map(items.map((item) => [item.id, item]))
  return list.map((id) => map.get(id)).filter(Boolean)
}

// 校验菜品表单并整理成数据库字段
async function prepareDish(payload = {}) {
  const name = text(payload.name, '菜品名称', { max: 20 })
  const flavor = payload.flavorId
    ? await findById('flavors', payload.flavorId, '口味')
    : await findByName('flavors', payload.flavor, '口味')
  const scenes = stringArray(payload.scenes, '适用场景', { minItems: 1, maxItems: 20, maxLength: 20 })
  const sceneRows = []
  for (const scene of scenes) sceneRows.push(await findByName('scenes', scene, '适用场景'))
  const materials = materialsArray(payload.materials, '所需食材', { minItems: 1, maxItems: 50 })
  const steps = stringArray(payload.steps, '烹饪步骤', { minItems: 1, maxItems: 50, maxLength: 500 })
  const tips = stringArray(payload.tips ?? [], '小贴士', { minItems: 0, maxItems: 20, maxLength: 300 })

  return {
    name,
    icon: normalizeIcon(payload.icon),
    image_url: normalizeImageUrl(payload.imageUrl ?? payload.image_url),
    flavor_id: flavor.id,
    kcal: integer(payload.kcal, '热量', { min: 0, max: 5000 }),
    minutes: integer(payload.minutes, '耗时', { min: 1, max: 1440 }),
    is_on_shelf: payload.isOnShelf === undefined ? 1 : (payload.isOnShelf ? 1 : 0),
    scenes: sceneRows.map((row) => row.id),
    materials,
    steps,
    tips
  }
}

// 保存菜品的场景、食材、步骤和小贴士（先删再插）
export async function saveDishRelations(conn, dishId, data) {
  for (const table of ['dish_scene', 'dish_material', 'dish_step', 'dish_tip']) {
    await conn.query(`DELETE FROM ${table} WHERE dish_id = ?`, [dishId])
  }
  for (const sceneId of data.scenes) {
    await conn.query('INSERT INTO dish_scene (dish_id, dictionary_item_id) VALUES (?, ?)', [dishId, sceneId])
  }
  for (let i = 0; i < data.materials.length; i++) {
    const item = data.materials[i]
    await conn.query(
      'INSERT INTO dish_material (dish_id, name, amount, sort_no) VALUES (?, ?, ?, ?)',
      [dishId, item.name, item.amount || '', i + 1]
    )
  }
  for (let i = 0; i < data.steps.length; i++) {
    await conn.query('INSERT INTO dish_step (dish_id, step_no, content) VALUES (?, ?, ?)', [
      dishId,
      i + 1,
      data.steps[i]
    ])
  }
  for (let i = 0; i < data.tips.length; i++) {
    await conn.query('INSERT INTO dish_tip (dish_id, tip_no, content) VALUES (?, ?, ?)', [
      dishId,
      i + 1,
      data.tips[i]
    ])
  }
}

// 新增菜品
export async function createDish(payload = {}) {
  const data = await prepareDish(payload)
  const dup = await queryOne('SELECT id FROM dish WHERE name = ? LIMIT 1', [data.name])
  if (dup) throw new ApiError(409, `菜品「${data.name}」已存在`)

  const id = await withTransaction(async (conn) => {
    const [result] = await conn.query(
      `INSERT INTO dish (name, icon, image_url, flavor_id, kcal, minutes, is_on_shelf)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [data.name, data.icon, data.image_url, data.flavor_id, data.kcal, data.minutes, data.is_on_shelf]
    )
    await saveDishRelations(conn, result.insertId, data)
    return result.insertId
  })
  return getDish(id, { publicOnly: false })
}

// 修改菜品
export async function updateDish(id, payload = {}) {
  const existing = await getDish(id, { publicOnly: false })
  const merged = {
    name: existing.name,
    icon: existing.icon,
    imageUrl: existing.imageUrl,
    flavor: existing.flavor,
    kcal: existing.kcal,
    minutes: existing.minutes,
    scenes: existing.scenes,
    materials: existing.materialItems,
    steps: existing.steps,
    tips: existing.tips,
    isOnShelf: existing.isOnShelf,
    ...payload
  }
  const data = await prepareDish(merged)
  const dup = await queryOne('SELECT id FROM dish WHERE name = ? AND id <> ? LIMIT 1', [data.name, id])
  if (dup) throw new ApiError(409, `菜品「${data.name}」已存在`)

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE dish
       SET name = ?, icon = ?, image_url = ?, flavor_id = ?, kcal = ?, minutes = ?, is_on_shelf = ?
       WHERE id = ?`,
      [data.name, data.icon, data.image_url, data.flavor_id, data.kcal, data.minutes, data.is_on_shelf, id]
    )
    await saveDishRelations(conn, id, data)
  })
  return getDish(id, { publicOnly: false })
}

// 上架或下架
export async function setDishStatus(id, payload = {}) {
  const on = payload.isOnShelf === undefined ? Boolean(toBool(payload.status)) : Boolean(payload.isOnShelf)
  const exists = await queryOne('SELECT id FROM dish WHERE id = ? LIMIT 1', [id])
  if (!exists) throw new ApiError(404, '菜品不存在')

  await query('UPDATE dish SET is_on_shelf = ? WHERE id = ?', [on ? 1 : 0, id])
  return getDish(id, { publicOnly: false })
}

// 删除菜品
export async function removeDish(id) {
  const exists = await queryOne('SELECT id FROM dish WHERE id = ? LIMIT 1', [id])
  if (!exists) throw new ApiError(404, '菜品不存在')
  await query('DELETE FROM dish WHERE id = ?', [id])
  return { message: '菜品已删除' }
}
