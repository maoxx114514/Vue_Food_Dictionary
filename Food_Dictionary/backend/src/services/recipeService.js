import { query, queryOne, withTransaction } from '../config/db.js'
import { ApiError, escapeLike, paginationFromQuery } from '../utils/http.js'
import { DIFFICULTIES } from '../utils/dictionary.js'
import { materialsArray, integer, money, oneOf, stringArray, text, uniqueStringArray } from '../utils/validate.js'
import { safeJsonParse, toSubmission } from '../utils/mappers.js'
import { getDishById, replaceDishRelations } from './dishService.js'
import {
  resolveDictionaryName,
  resolveDictionaryByIdInTx,
  resolveDictionaryByNameInTx
} from './dictionaryService.js'

const SUBMISSION_SELECT = `
  SELECT rs.*, u.username AS submitter_username, u.nickname AS submitter_nickname,
         f.name AS flavor_name, t.name AS type_name, t.slot AS type_slot,
         a.username AS reviewed_by_name
  FROM recipe_submission rs
  JOIN app_user u ON u.id = rs.submitter_user_id
  LEFT JOIN dictionary_item f ON f.id = rs.flavor_id
  LEFT JOIN dictionary_item t ON t.id = rs.type_id
  LEFT JOIN admin_user a ON a.id = rs.reviewed_by_admin_id
`

export async function getSubmissionById(id) {
  const row = await queryOne(`${SUBMISSION_SELECT} WHERE rs.id = ? LIMIT 1`, [id])
  return row ? toSubmission(row) : null
}

async function prepareRecipePayload(payload = {}, { currentId = null } = {}) {
  const name = text(payload.name, '食谱名称', { max: 20 })

  const dishDup = await queryOne('SELECT id FROM dish WHERE name = ? LIMIT 1', [name])
  if (dishDup) throw new ApiError(409, `已经有同名菜品「${name}」，请换一个名字`)
  const activeDup = await queryOne(
    "SELECT id FROM recipe_submission WHERE name = ? AND status IN ('pending', 'approved') AND id <> ? LIMIT 1",
    [name, currentId ?? 0]
  )
  if (activeDup) throw new ApiError(409, `已经有同名食谱正在审核或已通过审核，请换一个名字`)

  /* 提交时可以包含「待审核」的自定义字典项（已通过 / 待审核都可以），
     后端审核食谱时会再次校验：字典项必须已经通过「字典管理」审核才能通过食谱审核 */
  const catNames = uniqueStringArray(
    stringArray(payload.cats, '分类', { minItems: 1, maxItems: 10, maxLength: 20 })
  )
  const flavorName = text(payload.flavor, '口味', { max: 20 })
  const typeName = text(payload.type, '菜品类型', { max: 20 })
  const ingredientNames = uniqueStringArray(
    stringArray(payload.ingredients, '主要食材', { minItems: 1, maxItems: 15, maxLength: 20 })
  )
  const sceneNames = uniqueStringArray(
    stringArray(payload.scenes, '适用场景', { minItems: 1, maxItems: 15, maxLength: 20 })
  )
  const tags = uniqueStringArray(stringArray(payload.tags ?? [], '标签', { minItems: 0, maxItems: 15, maxLength: 20 }))

  const submittable = { allowedStatuses: ['approved', 'pending'] }
  for (const cat of catNames) {
    await resolveDictionaryName('categories', cat, '分类', submittable)
  }
  const flavorRow = await resolveDictionaryName('flavors', flavorName, '口味', submittable)
  const typeRow = await resolveDictionaryName('dishTypes', typeName, '菜品类型', submittable)
  if (!typeRow.slot) throw new ApiError(400, '菜品类型缺少推荐角色，无法提交')
  for (const ing of ingredientNames) {
    await resolveDictionaryName('ingredients', ing, '主要食材', submittable)
  }
  for (const scene of sceneNames) {
    await resolveDictionaryName('scenes', scene, '适用场景', submittable)
  }

  const materials = materialsArray(payload.materials, '所需食材', { minItems: 1, maxItems: 50 })
  const steps = stringArray(payload.steps, '烹饪步骤', { minItems: 1, maxItems: 50, maxLength: 500 })
  const tips = stringArray(payload.tips, '小贴士', { minItems: 1, maxItems: 20, maxLength: 500 })

  const emoji = text(payload.emoji, '图标', { required: false, max: 16, defaultValue: '🍳' }) || '🍳'
  const imageUrl = text(payload.image ?? payload.imageUrl, '图片地址', {
    required: false,
    max: 500,
    defaultValue: ''
  })
  if (imageUrl.startsWith('data:')) {
    throw new ApiError(400, '图片请先通过上传接口上传，再提交返回的图片地址')
  }

  const difficulty = oneOf(payload.difficulty, '难度', DIFFICULTIES)
  const spicy = integer(payload.spicy ?? 0, '辣度', { min: 0, max: 3, required: false, defaultValue: 0 })
  const price = money(payload.price ?? 0, '参考价格', { min: 0, max: 999999, required: false, defaultValue: 0 })
  const kcal = integer(payload.kcal, '热量', { min: 0, max: 99999 })
  const minutes = integer(payload.minutes, '耗时', { min: 1, max: 9999 })
  const timeText = text(payload.time ?? payload.timeText, '耗时文字', {
    required: false,
    max: 30,
    defaultValue: `约${minutes}分钟`
  }) || `约${minutes}分钟`
  const badge = text(payload.badge, '角标', {
    required: false,
    max: 30,
    defaultValue: `${minutes}分钟`
  }) || `${minutes}分钟`

  return {
    name,
    emoji,
    image_url: imageUrl,
    flavor_id: flavorRow.id,
    type_id: typeRow.id,
    difficulty,
    spicy,
    price,
    kcal,
    minutes,
    time_text: timeText,
    badge,
    cats_json: JSON.stringify(catNames),
    ingredients_json: JSON.stringify(ingredientNames),
    scenes_json: JSON.stringify(sceneNames),
    tags_json: JSON.stringify(tags),
    materials_json: JSON.stringify(materials.map((m) => m.text)),
    steps_json: JSON.stringify(steps),
    tips_json: JSON.stringify(tips)
  }
}

export async function createSubmission(userId, payload = {}) {
  const data = await prepareRecipePayload(payload)
  const result = await query(
    `INSERT INTO recipe_submission
      (submitter_user_id, status, name, emoji, image_url, flavor_id, type_id, difficulty, spicy, price, kcal, minutes,
       time_text, badge, cats_json, ingredients_json, scenes_json, tags_json, materials_json, steps_json, tips_json)
     VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      data.name,
      data.emoji,
      data.image_url,
      data.flavor_id,
      data.type_id,
      data.difficulty,
      data.spicy,
      data.price,
      data.kcal,
      data.minutes,
      data.time_text,
      data.badge,
      data.cats_json,
      data.ingredients_json,
      data.scenes_json,
      data.tags_json,
      data.materials_json,
      data.steps_json,
      data.tips_json
    ]
  )
  return getSubmissionById(result.insertId)
}

export async function listMyRecipes(userId) {
  const rows = await query(
    `${SUBMISSION_SELECT} WHERE rs.submitter_user_id = ? ORDER BY rs.submitted_at DESC, rs.id DESC`,
    [userId]
  )
  return rows.map(toSubmission)
}

export async function getMyRecipe(userId, id) {
  const row = await queryOne(
    `${SUBMISSION_SELECT} WHERE rs.id = ? AND rs.submitter_user_id = ? LIMIT 1`,
    [id, userId]
  )
  if (!row) throw new ApiError(404, '食谱不存在')
  return toSubmission(row)
}

export async function updateMyRecipe(userId, id, payload = {}) {
  const existing = await getMyRecipe(userId, id)
  if (existing.status === 'approved') {
    throw new ApiError(400, '已通过审核的食谱不能修改')
  }
  const data = await prepareRecipePayload(payload, { currentId: id })
  await query(
    `UPDATE recipe_submission
     SET name = ?, emoji = ?, image_url = ?, flavor_id = ?, type_id = ?, difficulty = ?, spicy = ?, price = ?,
         kcal = ?, minutes = ?, time_text = ?, badge = ?, cats_json = ?, ingredients_json = ?, scenes_json = ?,
         tags_json = ?, materials_json = ?, steps_json = ?, tips_json = ?,
         status = 'pending', reject_reason = NULL, reviewed_by_admin_id = NULL, reviewed_at = NULL, updated_at = NOW()
     WHERE id = ? AND submitter_user_id = ?`,
    [
      data.name,
      data.emoji,
      data.image_url,
      data.flavor_id,
      data.type_id,
      data.difficulty,
      data.spicy,
      data.price,
      data.kcal,
      data.minutes,
      data.time_text,
      data.badge,
      data.cats_json,
      data.ingredients_json,
      data.scenes_json,
      data.tags_json,
      data.materials_json,
      data.steps_json,
      data.tips_json,
      id,
      userId
    ]
  )
  return getMyRecipe(userId, id)
}

export async function deleteMyRecipe(userId, id) {
  const existing = await getMyRecipe(userId, id)
  if (existing.status === 'approved') {
    throw new ApiError(400, '已通过审核的食谱不能删除，请联系管理员在菜品管理中处理')
  }
  await query('DELETE FROM recipe_submission WHERE id = ? AND submitter_user_id = ?', [id, userId])
}

export async function listAdminRecipes({ status, keyword, page, pageSize } = {}) {
  const pg = paginationFromQuery({ page, pageSize }, { defaultPageSize: 10, maxPageSize: 100 })
  const where = []
  const params = []
  let filterStatus = ''
  if (status) {
    if (!['pending', 'approved', 'rejected'].includes(status)) throw new ApiError(400, '状态筛选不正确')
    filterStatus = status
    where.push('rs.status = ?')
    params.push(status)
  }
  if (keyword && String(keyword).trim()) {
    const like = `%${escapeLike(String(keyword).trim())}%`
    where.push('(rs.name LIKE ? OR u.username LIKE ? OR u.nickname LIKE ?)')
    params.push(like, like, like)
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM recipe_submission rs JOIN app_user u ON u.id = rs.submitter_user_id ${whereSql}`,
    params
  )
  const rows = await query(
    `${SUBMISSION_SELECT} ${whereSql} ORDER BY rs.submitted_at DESC, rs.id DESC LIMIT ? OFFSET ?`,
    [...params, pg.pageSize, pg.offset]
  )

  const statRows = await query('SELECT status, COUNT(*) AS count FROM recipe_submission GROUP BY status')
  const stats = { pending: 0, approved: 0, rejected: 0 }
  for (const r of statRows) {
    if (Object.prototype.hasOwnProperty.call(stats, r.status)) stats[r.status] = Number(r.count)
  }
  return {
    items: rows.map(toSubmission),
    total: Number(countRow?.total || 0),
    page: pg.page,
    pageSize: pg.pageSize,
    stats,
    filteredStatus: filterStatus
  }
}

async function loadSubmissionRowForUpdate(conn, id) {
  const [rows] = await conn.query(
    `${SUBMISSION_SELECT.replace('FROM recipe_submission rs', 'FROM recipe_submission rs')} WHERE rs.id = ? LIMIT 1 FOR UPDATE`,
    [id]
  )
  const row = rows[0]
  if (!row) throw new ApiError(404, '食谱提交不存在')
  return row
}

export async function approveSubmission(adminId, id) {
  const result = await withTransaction(async (conn) => {
    const row = await loadSubmissionRowForUpdate(conn, id)
    if (row.status !== 'pending') throw new ApiError(409, '只有待审核的食谱可以通过审核')

    const catNames = safeJsonParse(row.cats_json, [])
    const ingredientNames = safeJsonParse(row.ingredients_json, [])
    const sceneNames = safeJsonParse(row.scenes_json, [])
    const tags = safeJsonParse(row.tags_json, [])
    const materialsRaw = safeJsonParse(row.materials_json, [])
    const steps = safeJsonParse(row.steps_json, [])
    const tips = safeJsonParse(row.tips_json, [])

    if (!Array.isArray(catNames) || !catNames.length) {
      throw new ApiError(400, '无法通过审核：食谱缺少分类信息，请驳回后让用户重新填写')
    }
    if (!Array.isArray(ingredientNames) || !ingredientNames.length) {
      throw new ApiError(400, '无法通过审核：食谱缺少主要食材信息，请驳回后让用户重新填写')
    }
    if (!Array.isArray(sceneNames) || !sceneNames.length) {
      throw new ApiError(400, '无法通过审核：食谱缺少适用场景信息，请驳回后让用户重新填写')
    }

    /* 方案 A：通过前再次校验所引用的字典项仍处于 approved 状态 */
    const catRows = []
    for (const name of catNames) catRows.push(await resolveDictionaryByNameInTx(conn, 'categories', name, '分类'))
    const ingredientRows = []
    for (const name of ingredientNames) {
      ingredientRows.push(await resolveDictionaryByNameInTx(conn, 'ingredients', name, '主要食材'))
    }
    const sceneRows = []
    for (const name of sceneNames) sceneRows.push(await resolveDictionaryByNameInTx(conn, 'scenes', name, '适用场景'))
    const flavorRow = await resolveDictionaryByIdInTx(conn, 'flavors', row.flavor_id, '口味')
    const typeRow = await resolveDictionaryByIdInTx(conn, 'dishTypes', row.type_id, '菜品类型')
    if (!typeRow.slot) {
      throw new ApiError(400, '无法通过审核：菜品类型缺少推荐角色，请先到「字典管理」处理')
    }

    const dishDup = await queryOne('SELECT id FROM dish WHERE name = ? LIMIT 1', [row.name])
    if (dishDup) {
      throw new ApiError(409, `无法通过审核：菜品库中已有同名菜品「${row.name}」，请驳回后让用户修改名称`)
    }

    const materials = materialsArray(materialsRaw, '所需食材', { minItems: 1, maxItems: 50 })
    const stepList = stringArray(steps, '烹饪步骤', { minItems: 1, maxItems: 50, maxLength: 500 })
    const tipList = stringArray(tips, '小贴士', { minItems: 1, maxItems: 20, maxLength: 500 })
    const tagList = uniqueStringArray(stringArray(tags, '标签', { minItems: 0, maxItems: 15, maxLength: 20 }))

    const [insRes] = await conn.query(
      `INSERT INTO dish
        (name, emoji, image_url, flavor_id, type_id, difficulty, spicy, price, kcal, minutes, time_text, badge,
         is_on_shelf, source_submission_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        row.name,
        row.emoji || '🍳',
        row.image_url || '',
        flavorRow.id,
        typeRow.id,
        row.difficulty,
        row.spicy,
        row.price,
        row.kcal,
        row.minutes,
        row.time_text,
        row.badge,
        id
      ]
    )
    const dishId = insRes.insertId
    await replaceDishRelations(conn, dishId, {
      categoryIds: catRows.map((r) => r.id),
      ingredientIds: ingredientRows.map((r) => r.id),
      sceneIds: sceneRows.map((r) => r.id),
      tags: tagList,
      materials,
      steps: stepList,
      tips: tipList
    })

    await conn.query(
      `UPDATE recipe_submission
       SET status = 'approved', reject_reason = NULL, reviewed_by_admin_id = ?, reviewed_at = NOW(),
           approved_dish_id = ?, updated_at = NOW()
       WHERE id = ?`,
      [adminId, dishId, id]
    )
    return { dishId }
  })

  return {
    submission: await getSubmissionById(id),
    dish: await getDishById(result.dishId, { publicOnly: false })
  }
}

export async function deleteAdminRecipe(id) {
  return withTransaction(async (conn) => {
    const row = await loadSubmissionRowForUpdate(conn, id)
    if (row.status === 'approved' && row.approved_dish_id != null) {
      throw new ApiError(409, '该食谱已审核通过并生成菜品，请先在「菜品管理」删除对应菜品，再回来删除审核记录')
    }
    await conn.query('DELETE FROM recipe_submission WHERE id = ?', [id])
    return { id: row.id, name: row.name, status: row.status }
  })
}

export async function rejectSubmission(adminId, id, reason) {
  const rejectReason = text(reason, '驳回原因', { max: 500 })
  const existing = await queryOne('SELECT * FROM recipe_submission WHERE id = ? LIMIT 1', [id])
  if (!existing) throw new ApiError(404, '食谱提交不存在')
  if (existing.status !== 'pending') throw new ApiError(409, '只有待审核的食谱可以驳回')
  await query(
    `UPDATE recipe_submission
     SET status = 'rejected', reject_reason = ?, reviewed_by_admin_id = ?, reviewed_at = NOW(), updated_at = NOW()
     WHERE id = ?`,
    [rejectReason, adminId, id]
  )
  return getSubmissionById(id)
}
