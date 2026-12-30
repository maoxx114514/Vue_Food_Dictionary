import { query, queryOne } from '../config/db.js'
import { ApiError, escapeLike, toBool } from '../utils/http.js'
import {
  DB_TO_DIM,
  DIM_KEYS,
  DIM_LABEL,
  DICTIONARY_STATUSES,
  SLOTS,
  SLOT_LABEL,
  dbToDimension,
  dimensionToDb,
  normalizeDimension
} from '../utils/dictionary.js'
import { toDictionaryItem } from '../utils/mappers.js'
import { integer, oneOf, text, uniqueStringArray } from '../utils/validate.js'

const DICT_SELECT = `
  SELECT di.*, cu.username AS created_by_name, au.username AS reviewed_by_name
  FROM dictionary_item di
  LEFT JOIN app_user cu ON cu.id = di.created_by_user_id
  LEFT JOIN admin_user au ON au.id = di.reviewed_by_admin_id
`

function emptyGrouped() {
  const out = {}
  for (const key of DIM_KEYS) out[key] = []
  return out
}

function checkComma(name) {
  if (name.includes(',')) throw new ApiError(400, '选项名称不能包含英文逗号')
  return name
}

export async function getDictionaryItemById(id) {
  const row = await queryOne(`${DICT_SELECT} WHERE di.id = ? LIMIT 1`, [id])
  return row ? toDictionaryItem(row) : null
}

/* 前台筛选 / 推荐 / 下拉使用的字典：只返回已通过审核的选项，按维度分组 */
export async function listApprovedGrouped() {
  const rows = await query("SELECT * FROM dictionary_item WHERE status = 'approved' ORDER BY sort ASC, id ASC")
  const grouped = emptyGrouped()
  for (const row of rows) {
    const key = dbToDimension(row.dim)
    if (!grouped[key]) grouped[key] = []
    grouped[key].push({
      id: row.id,
      name: row.name,
      description: row.description || '',
      sort: row.sort,
      slot: row.slot || null,
      slotLabel: row.slot ? SLOT_LABEL[row.slot] || row.slot : '',
      isSeafood: Boolean(row.is_seafood)
    })
  }
  return grouped
}

/* 当前用户自己提交、仍在待审核的选项 */
export async function listPendingForUser(userId) {
  const rows = await query(
    "SELECT * FROM dictionary_item WHERE status = 'pending' AND created_by_user_id = ? ORDER BY sort ASC, id ASC",
    [userId]
  )
  const grouped = emptyGrouped()
  for (const row of rows) {
    const key = dbToDimension(row.dim)
    if (!grouped[key]) grouped[key] = []
    grouped[key].push({
      id: row.id,
      name: row.name,
      description: row.description || '',
      sort: row.sort,
      slot: row.slot || null,
      isSeafood: Boolean(row.is_seafood),
      status: row.status
    })
  }
  return grouped
}

export async function listAdminDictionaries({ dimension, status, keyword } = {}) {
  const where = []
  const params = []
  const dimKey = dimension ? normalizeDimension(dimension) : null
  if (dimension && !dimKey) throw new ApiError(400, '字典维度不正确')
  if (dimKey) {
    where.push('di.dim = ?')
    params.push(dimensionToDb(dimKey))
  }
  if (status) {
    if (!DICTIONARY_STATUSES.includes(status)) throw new ApiError(400, '状态筛选不正确')
    where.push('di.status = ?')
    params.push(status)
  }
  if (keyword && String(keyword).trim()) {
    const like = `%${escapeLike(String(keyword).trim())}%`
    where.push(
      '(di.name LIKE ? OR di.description LIKE ? OR cu.username LIKE ? OR di.reject_reason LIKE ?)'
    )
    params.push(like, like, like, like)
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const rows = await query(
    `${DICT_SELECT} ${whereSql} ORDER BY di.dim ASC, di.sort ASC, di.id ASC`,
    params
  )

  const statusRows = await query('SELECT status, COUNT(*) AS count FROM dictionary_item GROUP BY status')
  const stats = { pending: 0, approved: 0, rejected: 0, disabled: 0 }
  for (const r of statusRows) {
    if (Object.prototype.hasOwnProperty.call(stats, r.status)) stats[r.status] = Number(r.count)
  }

  const dimRows = await query(
    "SELECT dim, status, COUNT(*) AS count FROM dictionary_item GROUP BY dim, status"
  )
  const dimStats = {}
  for (const key of DIM_KEYS) {
    dimStats[key] = { total: 0, pending: 0, approved: 0, rejected: 0, disabled: 0 }
  }
  for (const r of dimRows) {
    const key = dbToDimension(r.dim)
    if (!dimStats[key]) continue
    if (Object.prototype.hasOwnProperty.call(dimStats[key], r.status)) {
      dimStats[key][r.status] = Number(r.count)
    }
    dimStats[key].total += Number(r.count)
  }

  const totalRow = await queryOne('SELECT COUNT(*) AS total FROM dictionary_item')
  return {
    items: rows.map(toDictionaryItem),
    stats,
    dimStats,
    total: Number(totalRow?.total || 0),
    filteredTotal: rows.length
  }
}

/* 前台用户临时新增一个待审核选项 */
export async function addCustomDictionaryItem(userId, payload = {}) {
  const dimKey = normalizeDimension(payload.dimension ?? payload.dim)
  if (!dimKey) throw new ApiError(400, '字典维度不正确')
  const dbDim = dimensionToDb(dimKey)
  const label = DIM_LABEL[dimKey] || '选项'
  const name = checkComma(text(payload.name, `${label}名称`, { max: 12 }))
  const description = text(payload.description, '说明', { required: false, max: 100, defaultValue: '' })

  let slot = null
  if (dbDim === 'dish_types') {
    slot = oneOf(payload.slot, '推荐角色', SLOTS)
  }
  let isSeafood = 0
  if (dbDim === 'ingredients') {
    isSeafood = toBool(payload.isSeafood, false) ? 1 : 0
  }

  const existing = await queryOne(
    'SELECT * FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1',
    [dbDim, name]
  )
  if (existing) {
    const statusMap = {
      approved: '该选项已存在，无需重复添加',
      pending: '该选项已提交审核，请等待管理员审核结果',
      rejected: `该选项曾被驳回${existing.reject_reason ? `（${existing.reject_reason}）` : ''}，请换一个名称`,
      disabled: '该选项已停用，请换一个名称'
    }
    throw new ApiError(409, statusMap[existing.status] || '该选项已存在')
  }

  const maxRow = await queryOne('SELECT COALESCE(MAX(sort), 0) AS maxSort FROM dictionary_item WHERE dim = ?', [dbDim])
  const sort = Number(maxRow?.maxSort || 0) + 1

  const result = await query(
    `INSERT INTO dictionary_item
      (dim, name, status, sort, description, slot, is_seafood, created_via, created_by_user_id)
     VALUES (?, ?, 'pending', ?, ?, ?, ?, 'user', ?)`,
    [dbDim, name, sort, description, slot, isSeafood, userId]
  )
  return getDictionaryItemById(result.insertId)
}

/* 后台新增字典项：默认直接为已通过状态 */
export async function adminCreateDictionaryItem(payload = {}) {
  const dimKey = normalizeDimension(payload.dimension ?? payload.dim)
  if (!dimKey) throw new ApiError(400, '请选择字典维度')
  const dbDim = dimensionToDb(dimKey)
  const label = DIM_LABEL[dimKey] || '选项'
  const name = checkComma(text(payload.name, `${label}名称`, { max: 20 }))
  const sort = integer(payload.sort ?? 0, '排序', { min: 0, max: 9999, required: false, defaultValue: 0 })
  const description = text(payload.description, '说明', { required: false, max: 200, defaultValue: '' })

  let slot = null
  if (dbDim === 'dish_types') {
    slot = oneOf(payload.slot, '推荐角色', SLOTS)
  }
  let isSeafood = 0
  if (dbDim === 'ingredients') {
    isSeafood = toBool(payload.isSeafood, false) ? 1 : 0
  }
  const status = payload.status === 'disabled' ? 'disabled' : 'approved'

  const existing = await queryOne(
    'SELECT id FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1',
    [dbDim, name]
  )
  if (existing) throw new ApiError(409, `该维度下已存在同名选项「${name}」`)

  const result = await query(
    `INSERT INTO dictionary_item
      (dim, name, status, sort, description, slot, is_seafood, created_via, created_by_user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', NULL)`,
    [dbDim, name, status, sort, description, slot, isSeafood]
  )
  return getDictionaryItemById(result.insertId)
}

export async function adminUpdateDictionaryItem(id, payload = {}) {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '字典项不存在')
  const dimKey = dbToDimension(row.dim)
  const label = DIM_LABEL[dimKey] || '选项'

  const name = payload.name !== undefined
    ? checkComma(text(payload.name, `${label}名称`, { max: 20 }))
    : row.name
  const sort = payload.sort !== undefined
    ? integer(payload.sort, '排序', { min: 0, max: 9999 })
    : row.sort
  const description = payload.description !== undefined
    ? text(payload.description, '说明', { required: false, max: 200, defaultValue: '' })
    : row.description

  let slot = row.slot
  if (row.dim === 'dish_types') {
    if (payload.slot !== undefined) slot = oneOf(payload.slot, '推荐角色', SLOTS)
    if (!slot) throw new ApiError(400, '请选择该菜品类型的推荐角色')
  } else {
    slot = null
  }

  let isSeafood = row.is_seafood
  if (row.dim === 'ingredients' && payload.isSeafood !== undefined) {
    isSeafood = toBool(payload.isSeafood, Boolean(row.is_seafood)) ? 1 : 0
  }

  if (name !== row.name) {
    const dup = await queryOne(
      'SELECT id FROM dictionary_item WHERE dim = ? AND name = ? AND id <> ? LIMIT 1',
      [row.dim, name, id]
    )
    if (dup) throw new ApiError(409, `该维度下已存在同名选项「${name}」`)
  }

  await query(
    `UPDATE dictionary_item
     SET name = ?, sort = ?, description = ?, slot = ?, is_seafood = ?
     WHERE id = ?`,
    [name, sort, description, slot, isSeafood, id]
  )
  return getDictionaryItemById(id)
}

/* 字典项与菜品的关联关系：分类/食材/场景走关联表，口味/菜品类型走 dish 上的外键 */
const DICT_DISH_RELATION_SQL = {
  categories: `
    SELECT d.id, d.name, d.emoji, d.image_url, d.is_on_shelf
    FROM dish d
    JOIN dish_category r ON r.dish_id = d.id
    WHERE r.dict_item_id = ?
    ORDER BY d.id ASC
  `,
  flavors: `
    SELECT d.id, d.name, d.emoji, d.image_url, d.is_on_shelf
    FROM dish d
    WHERE d.flavor_id = ?
    ORDER BY d.id ASC
  `,
  dish_types: `
    SELECT d.id, d.name, d.emoji, d.image_url, d.is_on_shelf
    FROM dish d
    WHERE d.type_id = ?
    ORDER BY d.id ASC
  `,
  ingredients: `
    SELECT d.id, d.name, d.emoji, d.image_url, d.is_on_shelf
    FROM dish d
    JOIN dish_ingredient r ON r.dish_id = d.id
    WHERE r.dict_item_id = ?
    ORDER BY d.id ASC
  `,
  scenes: `
    SELECT d.id, d.name, d.emoji, d.image_url, d.is_on_shelf
    FROM dish d
    JOIN dish_scene r ON r.dish_id = d.id
    WHERE r.dict_item_id = ?
    ORDER BY d.id ASC
  `
}

async function queryAssociatedDishes(dim, id) {
  const sql = DICT_DISH_RELATION_SQL[dim]
  if (!sql) return []
  return query(sql, [id])
}

/* 删除字典项前查询关联菜品：前端删除弹窗会展示这些菜品，存在关联菜品时不允许删除 */
export async function listDictionaryAssociatedDishes(id) {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '字典项不存在')
  const dishes = await queryAssociatedDishes(row.dim, id)
  const dimKey = dbToDimension(row.dim)
  return {
    item: toDictionaryItem(row),
    dimension: dimKey,
    dimensionLabel: DIM_LABEL[dimKey] || '选项',
    total: dishes.length,
    dishes: dishes.map((d) => ({
      id: d.id,
      name: d.name,
      emoji: d.emoji || '',
      image: d.image_url || '',
      isOnShelf: Boolean(d.is_on_shelf)
    }))
  }
}

export async function adminDeleteDictionaryItem(id) {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '字典项不存在')
  const dishes = await queryAssociatedDishes(row.dim, id)
  if (dishes.length > 0) {
    throw new ApiError(
      409,
      `该选项仍被 ${dishes.length} 道菜品使用，请先在「菜品管理」中删除关联菜品后再删除`
    )
  }
  await query('DELETE FROM dictionary_item WHERE id = ?', [id])
}

export async function reviewDictionaryItem(adminId, id, action, reason = '') {
  const row = await queryOne('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  if (!row) throw new ApiError(404, '字典项不存在')
  const label = '选项'

  if (action === 'approve') {
    if (row.status !== 'pending') throw new ApiError(409, '只有待审核的选项可以审核通过')
    if (row.dim === 'dish_types' && !row.slot) {
      throw new ApiError(400, '该菜品类型缺少推荐角色，请先编辑补充后再通过')
    }
    await query(
      `UPDATE dictionary_item
       SET status = 'approved', reject_reason = NULL, reviewed_by_admin_id = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [adminId, id]
    )
    return { item: await getDictionaryItemById(id), message: `已通过审核，前台现在可以使用该${label}` }
  }

  if (action === 'reject') {
    if (row.status !== 'pending') throw new ApiError(409, '只有待审核的选项可以驳回')
    const rejectReason = text(reason, '驳回原因', { max: 255 })
    await query(
      `UPDATE dictionary_item
       SET status = 'rejected', reject_reason = ?, reviewed_by_admin_id = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [rejectReason, adminId, id]
    )
    return { item: await getDictionaryItemById(id), message: '已驳回该选项' }
  }

  if (action === 'disable') {
    if (row.status !== 'approved') throw new ApiError(409, '只有已通过的选项可以停用')
    await query(
      `UPDATE dictionary_item
       SET status = 'disabled', reviewed_by_admin_id = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [adminId, id]
    )
    return { item: await getDictionaryItemById(id), message: '已停用该选项' }
  }

  if (action === 'enable') {
    if (row.status !== 'disabled') throw new ApiError(409, '只有已停用的选项可以启用')
    await query(
      `UPDATE dictionary_item
       SET status = 'approved', reject_reason = NULL, reviewed_by_admin_id = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [adminId, id]
    )
    return { item: await getDictionaryItemById(id), message: '已重新启用该选项' }
  }

  throw new ApiError(400, '不支持的审核操作')
}

/* ================= 供菜品 / 食谱提交校验引用的辅助函数 ================= */

function statusText(status) {
  return { pending: '待审核', rejected: '已驳回', disabled: '已停用', approved: '已通过' }[status] || status
}

/* 按名称解析字典项；默认只允许 approved。可在后台编辑菜品时允许已停用的旧值 */
export async function resolveDictionaryName(dimKey, name, label, { allowedStatuses = ['approved'] } = {}) {
  const dbDim = dimensionToDb(dimKey)
  const value = String(name ?? '').trim()
  if (!value) throw new ApiError(400, `请选择${label}`)
  const row = await queryOne(
    'SELECT * FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1',
    [dbDim, value]
  )
  if (!row) throw new ApiError(400, `${label}「${value}」不存在，请重新选择或先到字典管理中添加`)
  if (!allowedStatuses.includes(row.status)) {
    if (row.status === 'pending') {
      throw new ApiError(400, `${label}「${value}」待审核，需要等待管理员审核通过后才能使用`)
    }
    throw new ApiError(400, `${label}「${value}」${statusText(row.status)}，请重新选择`)
  }
  return row
}

export async function resolveApprovedDictionaryName(dimKey, name, label) {
  return resolveDictionaryName(dimKey, name, label, { allowedStatuses: ['approved'] })
}

/* 在审批事务里通过 id 校验字典项（事务连接作为参数传入） */
export async function resolveDictionaryByIdInTx(conn, dimKey, id, label) {
  if (id == null) throw new ApiError(400, `无法通过审核：缺少${label}信息，请驳回后让用户重新填写`)
  const [rows] = await conn.query('SELECT * FROM dictionary_item WHERE id = ? LIMIT 1', [id])
  const row = rows[0]
  if (!row || row.dim !== dimensionToDb(dimKey)) {
    throw new ApiError(400, `无法通过审核：${label}不存在，请驳回后让用户重新选择`)
  }
  if (row.status !== 'approved') {
    throw new ApiError(
      400,
      `无法通过审核：${label}「${row.name}」尚未通过字典审核（${statusText(row.status)}），请先到「字典管理」处理，或先驳回该食谱`
    )
  }
  return row
}

/* 在审批事务里按名称校验并返回字典项 */
export async function resolveDictionaryByNameInTx(conn, dimKey, name, label) {
  const [rows] = await conn.query(
    'SELECT * FROM dictionary_item WHERE dim = ? AND name = ? LIMIT 1',
    [dimensionToDb(dimKey), name]
  )
  const row = rows[0]
  if (!row) {
    throw new ApiError(400, `无法通过审核：${label}「${name}」不存在，请驳回后让用户重新选择`)
  }
  if (row.status !== 'approved') {
    throw new ApiError(
      400,
      `无法通过审核：${label}「${name}」尚未通过字典审核（${statusText(row.status)}），请先到「字典管理」处理，或先驳回该食谱`
    )
  }
  return row
}
