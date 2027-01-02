// 食谱业务：我的食谱提交、修改、删除，以及后台审核
import { query, queryOne, withTransaction } from '../config/db.js'
import { ApiError } from '../utils/response.js'
import { escapeLike, paginationFromQuery } from '../utils/query.js'
import { integer, materialsArray, stringArray, text } from '../utils/validate.js'
import { toRecipe } from '../utils/mapper.js'
import { findById, findByName, findByNameTx } from './dict.js'
import {
  DEFAULT_DISH_ICON,
  normalizeIcon,
  normalizeImageUrl,
  saveDishRelations
} from './dish.js'

// 查询食谱时共用的 SELECT
const SELECT = `SELECT rs.*, f.name AS flavor_name,
  u.username AS submitter_username, u.nickname AS submitter_nickname
  FROM recipe_submission rs
  JOIN dictionary_item f ON f.id = rs.flavor_id
  JOIN app_user u ON u.id = rs.submitter_user_id`

// 校验食谱表单并整理成数据库字段
async function prepareRecipe(payload = {}) {
  const name = text(payload.name, '食谱名称', { max: 20 })
  const flavor = payload.flavorId
    ? await findById('flavors', payload.flavorId, '口味')
    : await findByName('flavors', payload.flavor, '口味')
  const scenes = stringArray(payload.scenes, '适用场景', { minItems: 1, maxItems: 20, maxLength: 20 })
  for (const scene of scenes) await findByName('scenes', scene, '适用场景')

  return {
    name,
    icon: normalizeIcon(payload.icon),
    image_url: normalizeImageUrl(payload.imageUrl ?? payload.image_url),
    flavor_id: flavor.id,
    kcal: integer(payload.kcal, '热量', { min: 0, max: 5000 }),
    minutes: integer(payload.minutes, '耗时', { min: 1, max: 1440 }),
    scenes: [...new Set(scenes)],
    materials: materialsArray(payload.materials, '所需食材', { minItems: 1, maxItems: 50 })
      .map((item) => ({ name: item.name, amount: item.amount || '' })),
    steps: stringArray(payload.steps, '烹饪步骤', { minItems: 1, maxItems: 50, maxLength: 500 }),
    tips: stringArray(payload.tips ?? [], '小贴士', { minItems: 0, maxItems: 20, maxLength: 300 })
  }
}

// 按编号查询食谱
export async function getRecipe(id) {
  const row = await queryOne(`${SELECT} WHERE rs.id = ? LIMIT 1`, [id])
  if (!row) throw new ApiError(404, '食谱不存在')
  return toRecipe(row)
}

// 提交新食谱，等待后台审核
export async function createRecipe(userId, payload = {}) {
  const data = await prepareRecipe(payload)

  const dupDish = await queryOne('SELECT id FROM dish WHERE name = ? LIMIT 1', [data.name])
  if (dupDish) throw new ApiError(409, `菜品「${data.name}」已存在，换个名字吧`)

  const dupRecipe = await queryOne(
    "SELECT id FROM recipe_submission WHERE name = ? AND status IN ('pending','approved') LIMIT 1",
    [data.name]
  )
  if (dupRecipe) throw new ApiError(409, `食谱「${data.name}」已提交过，请勿重复提交`)

  const result = await query(
    `INSERT INTO recipe_submission
      (submitter_user_id, status, name, icon, image_url, flavor_id, kcal, minutes,
       scenes_json, materials_json, steps_json, tips_json)
     VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      data.name,
      data.icon,
      data.image_url,
      data.flavor_id,
      data.kcal,
      data.minutes,
      JSON.stringify(data.scenes),
      JSON.stringify(data.materials),
      JSON.stringify(data.steps),
      JSON.stringify(data.tips)
    ]
  )
  return getRecipe(result.insertId)
}

// 我的食谱列表
export async function listMine(userId) {
  const rows = await query(
    `${SELECT} WHERE rs.submitter_user_id = ? ORDER BY rs.created_at DESC, rs.id DESC`,
    [userId]
  )
  return rows.map(toRecipe)
}

// 我的单条食谱
export async function getMine(userId, id) {
  const row = await queryOne(`${SELECT} WHERE rs.id = ? LIMIT 1`, [id])
  if (!row) throw new ApiError(404, '食谱不存在')
  if (row.submitter_user_id !== userId) throw new ApiError(403, '无权查看该食谱')
  return toRecipe(row)
}

// 修改我的食谱；已通过的不能修改
export async function updateMine(userId, id, payload = {}) {
  const row = await queryOne('SELECT * FROM recipe_submission WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '食谱不存在')
  if (row.submitter_user_id !== userId) throw new ApiError(403, '无权修改该食谱')
  if (row.status === 'approved') throw new ApiError(400, '已通过的食谱不能修改')

  const data = await prepareRecipe(payload)
  const dupDish = await queryOne('SELECT id FROM dish WHERE name = ? LIMIT 1', [data.name])
  if (dupDish) throw new ApiError(409, `菜品「${data.name}」已存在，换个名字吧`)

  const dupRecipe = await queryOne(
    "SELECT id FROM recipe_submission WHERE name = ? AND id <> ? AND status IN ('pending','approved') LIMIT 1",
    [data.name, id]
  )
  if (dupRecipe) throw new ApiError(409, `食谱「${data.name}」已提交过，请勿重复提交`)

  await query(
    `UPDATE recipe_submission
     SET status = 'pending', name = ?, icon = ?, image_url = ?, flavor_id = ?, kcal = ?, minutes = ?,
         scenes_json = ?, materials_json = ?, steps_json = ?, tips_json = ?,
         reject_reason = '', reviewed_by_admin_id = NULL, reviewed_at = NULL
     WHERE id = ?`,
    [
      data.name,
      data.icon,
      data.image_url,
      data.flavor_id,
      data.kcal,
      data.minutes,
      JSON.stringify(data.scenes),
      JSON.stringify(data.materials),
      JSON.stringify(data.steps),
      JSON.stringify(data.tips),
      id
    ]
  )
  return getRecipe(id)
}

// 删除我的未通过食谱
export async function removeMine(userId, id) {
  const row = await queryOne('SELECT * FROM recipe_submission WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '食谱不存在')
  if (row.submitter_user_id !== userId) throw new ApiError(403, '无权删除该食谱')
  if (row.status === 'approved') throw new ApiError(400, '已通过的食谱不能删除')

  await query('DELETE FROM recipe_submission WHERE id = ?', [id])
  return { message: '食谱已删除' }
}

// 后台分页查询食谱
export async function listAdmin({ status, keyword, page, pageSize } = {}) {
  const where = ['1=1']
  const params = []

  if (status && status !== 'all') {
    where.push('rs.status = ?')
    params.push(status)
  }
  if (keyword) {
    const like = `%${escapeLike(String(keyword).trim())}%`
    where.push('(rs.name LIKE ? OR u.username LIKE ? OR u.nickname LIKE ?)')
    params.push(like, like, like)
  }

  const p = paginationFromQuery({ page, pageSize }, { defaultPageSize: 6, maxPageSize: 100 })
  const [count, rows] = await Promise.all([
    queryOne(
      `SELECT COUNT(*) AS total FROM recipe_submission rs
       JOIN app_user u ON u.id = rs.submitter_user_id
       WHERE ${where.join(' AND ')}`,
      params
    ),
    query(
      `${SELECT} WHERE ${where.join(' AND ')}
       ORDER BY FIELD(rs.status,'pending','approved','rejected'), rs.created_at DESC, rs.id DESC
       LIMIT ? OFFSET ?`,
      [...params, p.pageSize, p.offset]
    )
  ])
  return { items: rows.map(toRecipe), total: count.total, page: p.page, pageSize: p.pageSize }
}

// 审核通过：在事务中生成菜品，并把食谱标记为已通过
export async function approveRecipe(adminId, id) {
  await withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT * FROM recipe_submission WHERE id = ? FOR UPDATE', [id])
    const row = rows[0]
    if (!row) throw new ApiError(404, '食谱不存在')
    if (row.status === 'approved') throw new ApiError(400, '该食谱已经通过审核，请勿重复操作')
    await approveIntoDish(conn, adminId, row)
  })
  return getRecipe(id)
}

// 把一条食谱写入 dish 及相关关联表
async function approveIntoDish(conn, adminId, row) {
  const [dup] = await conn.query('SELECT id FROM dish WHERE name = ? LIMIT 1', [row.name])
  if (dup[0]) throw new ApiError(409, `菜品库中已存在同名菜品「${row.name}」`)

  const [flavor] = await conn.query('SELECT id FROM dictionary_item WHERE id = ? AND dim = ? LIMIT 1', [
    row.flavor_id,
    'flavors'
  ])
  if (!flavor[0]) throw new ApiError(400, '口味不存在，请重新选择')

  const [result] = await conn.query(
    `INSERT INTO dish
      (name, icon, image_url, flavor_id, kcal, minutes, is_on_shelf, source_submission_id)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
    [row.name, row.icon || DEFAULT_DISH_ICON, row.image_url || '', row.flavor_id, row.kcal, row.minutes, row.id]
  )

  const scenes = JSON.parse(row.scenes_json || '[]')
  const materials = JSON.parse(row.materials_json || '[]')
  const steps = JSON.parse(row.steps_json || '[]')
  const tips = JSON.parse(row.tips_json || '[]')

  const sceneIds = []
  for (const scene of scenes) {
    sceneIds.push((await findByNameTx(conn, 'scenes', scene, '适用场景')).id)
  }

  await saveDishRelations(conn, result.insertId, {
    scenes: sceneIds,
    materials: materials.map((item) => typeof item === 'string' ? { name: item, amount: '' } : item),
    steps,
    tips
  })
  await conn.query(
    `UPDATE recipe_submission
     SET status = 'approved', reject_reason = '', reviewed_by_admin_id = ?, reviewed_at = NOW(), approved_dish_id = ?
     WHERE id = ?`,
    [adminId, result.insertId, row.id]
  )
  return result.insertId
}

// 驳回食谱并记录原因
export async function rejectRecipe(adminId, id, reason) {
  const reasonText = text(reason, '驳回原因', { max: 200 })
  const row = await queryOne('SELECT id, status FROM recipe_submission WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '食谱不存在')
  if (row.status === 'approved') throw new ApiError(400, '已通过的食谱不能驳回')

  await query(
    `UPDATE recipe_submission
     SET status = 'rejected', reject_reason = ?, reviewed_by_admin_id = ?, reviewed_at = NOW()
     WHERE id = ?`,
    [reasonText, adminId, id]
  )
  return getRecipe(id)
}

// 后台删除食谱
export async function removeRecipe(id) {
  const row = await queryOne('SELECT * FROM recipe_submission WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '食谱不存在')
  if (row.status === 'approved' && row.approved_dish_id) {
    const dish = await queryOne('SELECT id FROM dish WHERE id = ? LIMIT 1', [row.approved_dish_id])
    if (dish) throw new ApiError(409, '该食谱已通过审核并生成菜品，请先在菜品管理处删除对应菜品')
  }

  await query('DELETE FROM recipe_submission WHERE id = ?', [id])
  return { message: '食谱记录已删除' }
}
