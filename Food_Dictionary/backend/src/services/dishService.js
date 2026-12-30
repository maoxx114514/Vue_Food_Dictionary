import { query, queryOne, withTransaction } from '../config/db.js'
import {
  ApiError,
  escapeLike,
  paginationFromQuery,
  toBool,
  toQueryList
} from '../utils/http.js'
import { DIFFICULTIES } from '../utils/dictionary.js'
import { materialsArray, integer, money, oneOf, stringArray, text, uniqueStringArray } from '../utils/validate.js'
import { resolveDictionaryName } from './dictionaryService.js'

const BASE_SELECT = `
  SELECT d.*, f.name AS flavor_name, f.status AS flavor_status,
         t.name AS type_name, t.status AS type_status, t.slot AS type_slot
  FROM dish d
  JOIN dictionary_item f ON f.id = d.flavor_id
  JOIN dictionary_item t ON t.id = d.type_id
`

const SORT_SQL = {
  default: 'd.id ASC',
  'kcal-asc': 'd.kcal ASC, d.id ASC',
  'kcal-desc': 'd.kcal DESC, d.id ASC',
  'time-asc': 'd.minutes ASC, d.id ASC',
  'time-desc': 'd.minutes DESC, d.id ASC'
}

function relBucket() {
  return { cats: [], ingredients: [], scenes: [], tags: [], materials: [], steps: [], tips: [] }
}

export async function hydrateDishes(rows) {
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  const placeholders = ids.map(() => '?').join(',')
  const relMap = new Map(ids.map((id) => [id, relBucket()]))

  const [cats, ingredients, scenes, tags, materials, steps, tips] = await Promise.all([
    query(
      `SELECT dc.dish_id, di.name
       FROM dish_category dc JOIN dictionary_item di ON di.id = dc.dict_item_id
       WHERE dc.dish_id IN (${placeholders})
       ORDER BY di.sort ASC, di.id ASC`,
      ids
    ),
    query(
      `SELECT di_row.dish_id, di.name, di.is_seafood
       FROM dish_ingredient di_row JOIN dictionary_item di ON di.id = di_row.dict_item_id
       WHERE di_row.dish_id IN (${placeholders})
       ORDER BY di.sort ASC, di.id ASC`,
      ids
    ),
    query(
      `SELECT ds.dish_id, di.name
       FROM dish_scene ds JOIN dictionary_item di ON di.id = ds.dict_item_id
       WHERE ds.dish_id IN (${placeholders})
       ORDER BY di.sort ASC, di.id ASC`,
      ids
    ),
    query(
      `SELECT dt.dish_id, tg.name
       FROM dish_tag dt JOIN tag tg ON tg.id = dt.tag_id
       WHERE dt.dish_id IN (${placeholders})
       ORDER BY dt.sort_no ASC, tg.id ASC`,
      ids
    ),
    query(
      `SELECT dish_id, name, amount FROM dish_material
       WHERE dish_id IN (${placeholders})
       ORDER BY sort_no ASC, id ASC`,
      ids
    ),
    query(
      `SELECT dish_id, step_no, content FROM dish_step
       WHERE dish_id IN (${placeholders})
       ORDER BY step_no ASC, id ASC`,
      ids
    ),
    query(
      `SELECT dish_id, content FROM dish_tip
       WHERE dish_id IN (${placeholders})
       ORDER BY sort_no ASC, id ASC`,
      ids
    )
  ])

  for (const r of cats) relMap.get(r.dish_id)?.cats.push(r.name)
  for (const r of ingredients) relMap.get(r.dish_id)?.ingredients.push(r.name)
  for (const r of scenes) relMap.get(r.dish_id)?.scenes.push(r.name)
  for (const r of tags) relMap.get(r.dish_id)?.tags.push(r.name)
  for (const r of materials) relMap.get(r.dish_id)?.materials.push({ name: r.name, amount: r.amount || '' })
  for (const r of steps) relMap.get(r.dish_id)?.steps.push(r.content)
  for (const r of tips) relMap.get(r.dish_id)?.tips.push(r.content)

  return rows.map((row) => {
    const rel = relMap.get(row.id) || relBucket()
    const onShelf = Boolean(row.is_on_shelf)
    return {
      id: row.id,
      name: row.name,
      emoji: row.emoji || '',
      image: row.image_url || '',
      imageUrl: row.image_url || '',
      flavorId: row.flavor_id,
      flavor: row.flavor_name,
      typeId: row.type_id,
      type: row.type_name,
      slot: row.type_slot || '',
      difficulty: row.difficulty,
      spicy: row.spicy,
      price: row.price,
      kcal: row.kcal,
      minutes: row.minutes,
      time: row.time_text,
      badge: row.badge,
      status: onShelf,
      isOnShelf: onShelf,
      sourceSubmissionId: row.source_submission_id ?? null,
      cats: rel.cats,
      ingredients: rel.ingredients,
      scenes: rel.scenes,
      tags: rel.tags,
      materials: rel.materials.map((m) => `${m.name} ${m.amount}`.trim()),
      materialItems: rel.materials,
      steps: rel.steps,
      tips: rel.tips,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }
  })
}

export function parseDishFilters(q = {}) {
  const sortKey = SORT_SQL[q.sort] ? q.sort : 'default'
  const hasStatus = q.status !== undefined && q.status !== null && q.status !== ''
  return {
    flavor: String(q.flavor || '').trim(),
    type: String(q.type || '').trim(),
    difficulty: String(q.difficulty || '').trim(),
    category: String(q.category || q.cat || '').trim(),
    ingredients: toQueryList(q.ingredients ?? q.ingredient),
    scenes: toQueryList(q.scenes ?? q.scene),
    keyword: String(q.keyword ?? q.search ?? '').trim(),
    onShelf: hasStatus ? toBool(q.status) : undefined,
    sort: sortKey,
    page: q.page,
    pageSize: q.pageSize
  }
}

function buildDishWhere(filters, { publicOnly } = {}) {
  const where = []
  const params = []
  if (publicOnly) {
    where.push('d.is_on_shelf = 1')
  } else if (filters.onShelf !== undefined) {
    where.push('d.is_on_shelf = ?')
    params.push(filters.onShelf ? 1 : 0)
  }
  if (filters.flavor) {
    where.push("d.flavor_id IN (SELECT id FROM dictionary_item WHERE dim = 'flavors' AND name = ?)")
    params.push(filters.flavor)
  }
  if (filters.type) {
    where.push("d.type_id IN (SELECT id FROM dictionary_item WHERE dim = 'dish_types' AND name = ?)")
    params.push(filters.type)
  }
  if (filters.difficulty) {
    if (!DIFFICULTIES.includes(filters.difficulty)) throw new ApiError(400, '难度筛选不正确')
    where.push('d.difficulty = ?')
    params.push(filters.difficulty)
  }
  if (filters.category) {
    where.push(
      `EXISTS (
        SELECT 1 FROM dish_category dc JOIN dictionary_item di ON di.id = dc.dict_item_id
        WHERE dc.dish_id = d.id AND di.name = ?
      )`
    )
    params.push(filters.category)
  }
  for (const name of filters.ingredients) {
    where.push(
      `EXISTS (
        SELECT 1 FROM dish_ingredient dgi JOIN dictionary_item dgi2 ON dgi2.id = dgi.dict_item_id
        WHERE dgi.dish_id = d.id AND dgi2.name = ?
      )`
    )
    params.push(name)
  }
  if (filters.scenes.length) {
    const marks = filters.scenes.map(() => '?').join(',')
    where.push(
      `EXISTS (
        SELECT 1 FROM dish_scene ds JOIN dictionary_item dsi ON dsi.id = ds.dict_item_id
        WHERE ds.dish_id = d.id AND dsi.name IN (${marks})
      )`
    )
    params.push(...filters.scenes)
  }
  if (filters.keyword) {
    const like = `%${escapeLike(filters.keyword)}%`
    where.push(
      `(d.name LIKE ?
        OR EXISTS (
          SELECT 1 FROM dish_tag dt JOIN tag tg ON tg.id = dt.tag_id
          WHERE dt.dish_id = d.id AND tg.name LIKE ?
        )
        OR EXISTS (
          SELECT 1 FROM dish_ingredient dgi JOIN dictionary_item dgi2 ON dgi2.id = dgi.dict_item_id
          WHERE dgi.dish_id = d.id AND dgi2.name LIKE ?
        )
        OR EXISTS (
          SELECT 1 FROM dish_material dm
          WHERE dm.dish_id = d.id AND dm.name LIKE ?
        )
        OR EXISTS (
          SELECT 1 FROM dictionary_item df
          WHERE df.id = d.flavor_id AND df.name LIKE ?
        )
        OR EXISTS (
          SELECT 1 FROM dictionary_item dt2
          WHERE dt2.id = d.type_id AND dt2.name LIKE ?
        )
        OR EXISTS (
          SELECT 1 FROM dish_category dc2 JOIN dictionary_item dcat ON dcat.id = dc2.dict_item_id
          WHERE dc2.dish_id = d.id AND dcat.name LIKE ?
        )
        OR EXISTS (
          SELECT 1 FROM dish_scene ds2 JOIN dictionary_item dsc ON dsc.id = ds2.dict_item_id
          WHERE ds2.dish_id = d.id AND dsc.name LIKE ?
        ))`
    )
    params.push(like, like, like, like, like, like, like, like)
  }
  return { whereSql: where.length ? `WHERE ${where.join(' AND ')}` : '', params }
}

export async function listDishes(filters, { publicOnly = true, defaultPageSize = 12 } = {}) {
  const { page, pageSize, offset } = paginationFromQuery(filters, { defaultPageSize, maxPageSize: 100 })
  const { whereSql, params } = buildDishWhere(filters, { publicOnly })
  const sortSql = SORT_SQL[filters.sort] || SORT_SQL.default

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM dish d ${whereSql}`, params)
  const total = Number(countRow?.total || 0)

  const idRows = await query(
    `SELECT d.id FROM dish d ${whereSql} ORDER BY ${sortSql} LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  )
  const ids = idRows.map((r) => r.id)
  let items = []
  if (ids.length) {
    const marks = ids.map(() => '?').join(',')
    const rows = await query(`${BASE_SELECT} WHERE d.id IN (${marks})`, ids)
    const hydrated = await hydrateDishes(rows)
    const byId = new Map(hydrated.map((d) => [d.id, d]))
    items = ids.map((id) => byId.get(id)).filter(Boolean)
  }
  return { items, total, page, pageSize }
}

export async function getDishById(id, { publicOnly = true } = {}) {
  const extra = publicOnly ? 'AND d.is_on_shelf = 1' : ''
  const row = await queryOne(`${BASE_SELECT} WHERE d.id = ? ${extra} LIMIT 1`, [id])
  if (!row) throw new ApiError(404, '菜品不存在或已下架')
  const [dish] = await hydrateDishes([row])
  return dish
}

/* 按 id 批量查询菜品（保持传入顺序；用于点赞 / 收藏 / 浏览记录） */
export async function getDishesByIds(ids, { publicOnly = true } = {}) {
  const list = Array.from(new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0)))
  if (!list.length) return []
  const marks = list.map(() => '?').join(',')
  const extra = publicOnly ? 'AND d.is_on_shelf = 1' : ''
  const rows = await query(`${BASE_SELECT} WHERE d.id IN (${marks}) ${extra}`, list)
  const hydrated = await hydrateDishes(rows)
  const byId = new Map(hydrated.map((d) => [d.id, d]))
  return ids.map((id) => byId.get(Number(id))).filter(Boolean)
}

async function prepareDishPayload(payload = {}, { existing = null } = {}) {
  const allowedStatuses = existing ? ['approved', 'disabled'] : ['approved']

  const name = text(payload.name, '菜名', { max: 50 })
  const flavorName = text(payload.flavor ?? payload.flavorName, '口味', { max: 20 })
  const typeName = text(payload.type ?? payload.typeName, '菜品类型', { max: 20 })
  const flavorRow = await resolveDictionaryName('flavors', flavorName, '口味', { allowedStatuses })
  const typeRow = await resolveDictionaryName('dishTypes', typeName, '菜品类型', { allowedStatuses })
  if (!typeRow.slot) throw new ApiError(400, '该菜品类型缺少推荐角色，请先到字典管理补充')

  const emoji = text(payload.emoji, '图标', { required: false, max: 16, defaultValue: '🍳' }) || '🍳'
  const imageUrl = text(payload.image ?? payload.imageUrl, '图片地址', {
    required: false,
    max: 500,
    defaultValue: ''
  })
  if (imageUrl.startsWith('data:')) {
    throw new ApiError(400, '图片请先通过上传接口上传，再填写返回的图片地址')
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
  const onShelfRaw = payload.isOnShelf ?? payload.status ?? payload.onShelf
  const isOnShelf = toBool(onShelfRaw, true) ? 1 : 0

  const catNames = uniqueStringArray(stringArray(payload.cats, '分类', { minItems: 1, maxItems: 10, maxLength: 20 }))
  const ingredientNames = uniqueStringArray(
    stringArray(payload.ingredients, '主要食材', { minItems: 1, maxItems: 15, maxLength: 20 })
  )
  const sceneNames = uniqueStringArray(stringArray(payload.scenes, '适用场景', { minItems: 1, maxItems: 15, maxLength: 20 }))
  const tags = uniqueStringArray(stringArray(payload.tags ?? [], '标签', { minItems: 0, maxItems: 15, maxLength: 20 }))

  const catRows = []
  for (const n of catNames) catRows.push(await resolveDictionaryName('categories', n, '分类', { allowedStatuses }))
  const ingredientRows = []
  for (const n of ingredientNames) {
    ingredientRows.push(await resolveDictionaryName('ingredients', n, '主要食材', { allowedStatuses }))
  }
  const sceneRows = []
  for (const n of sceneNames) sceneRows.push(await resolveDictionaryName('scenes', n, '适用场景', { allowedStatuses }))

  const materials = materialsArray(payload.materials, '所需食材', { minItems: 1, maxItems: 50 })
  const steps = stringArray(payload.steps, '烹饪步骤', { minItems: 1, maxItems: 50, maxLength: 500 })
  const tips = stringArray(payload.tips, '小贴士', { minItems: 1, maxItems: 20, maxLength: 500 })

  return {
    name,
    emoji,
    imageUrl,
    flavorId: flavorRow.id,
    typeId: typeRow.id,
    difficulty,
    spicy,
    price,
    kcal,
    minutes,
    timeText,
    badge,
    isOnShelf,
    categoryIds: catRows.map((r) => r.id),
    ingredientIds: ingredientRows.map((r) => r.id),
    sceneIds: sceneRows.map((r) => r.id),
    tags,
    materials,
    steps,
    tips
  }
}

export async function replaceDishRelations(conn, dishId, data) {
  await conn.query('DELETE FROM dish_category WHERE dish_id = ?', [dishId])
  await conn.query('DELETE FROM dish_ingredient WHERE dish_id = ?', [dishId])
  await conn.query('DELETE FROM dish_scene WHERE dish_id = ?', [dishId])
  await conn.query('DELETE FROM dish_tag WHERE dish_id = ?', [dishId])
  await conn.query('DELETE FROM dish_material WHERE dish_id = ?', [dishId])
  await conn.query('DELETE FROM dish_step WHERE dish_id = ?', [dishId])
  await conn.query('DELETE FROM dish_tip WHERE dish_id = ?', [dishId])

  for (const id of data.categoryIds) {
    await conn.query('INSERT INTO dish_category (dish_id, dict_item_id) VALUES (?, ?)', [dishId, id])
  }
  for (const id of data.ingredientIds) {
    await conn.query('INSERT INTO dish_ingredient (dish_id, dict_item_id) VALUES (?, ?)', [dishId, id])
  }
  for (const id of data.sceneIds) {
    await conn.query('INSERT INTO dish_scene (dish_id, dict_item_id) VALUES (?, ?)', [dishId, id])
  }
  for (let i = 0; i < data.tags.length; i += 1) {
    const tagName = data.tags[i]
    const [tagRes] = await conn.query(
      'INSERT INTO tag (name) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)',
      [tagName]
    )
    await conn.query('INSERT INTO dish_tag (dish_id, tag_id, sort_no) VALUES (?, ?, ?)', [
      dishId,
      tagRes.insertId,
      i
    ])
  }
  for (let i = 0; i < data.materials.length; i += 1) {
    const m = data.materials[i]
    await conn.query('INSERT INTO dish_material (dish_id, name, amount, sort_no) VALUES (?, ?, ?, ?)', [
      dishId,
      m.name,
      m.amount,
      i
    ])
  }
  for (let i = 0; i < data.steps.length; i += 1) {
    await conn.query('INSERT INTO dish_step (dish_id, step_no, content) VALUES (?, ?, ?)', [
      dishId,
      i + 1,
      data.steps[i]
    ])
  }
  for (let i = 0; i < data.tips.length; i += 1) {
    await conn.query('INSERT INTO dish_tip (dish_id, content, sort_no) VALUES (?, ?, ?)', [
      dishId,
      data.tips[i],
      i
    ])
  }
}

export async function createDish(payload = {}) {
  const data = await prepareDishPayload(payload)
  const dishId = await withTransaction(async (conn) => {
    const [res] = await conn.query(
      `INSERT INTO dish
        (name, emoji, image_url, flavor_id, type_id, difficulty, spicy, price, kcal, minutes, time_text, badge, is_on_shelf)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name,
        data.emoji,
        data.imageUrl,
        data.flavorId,
        data.typeId,
        data.difficulty,
        data.spicy,
        data.price,
        data.kcal,
        data.minutes,
        data.timeText,
        data.badge,
        data.isOnShelf
      ]
    )
    await replaceDishRelations(conn, res.insertId, data)
    return res.insertId
  })
  return getDishById(dishId, { publicOnly: false })
}

export async function updateDish(id, payload = {}) {
  const existing = await queryOne('SELECT * FROM dish WHERE id = ? LIMIT 1', [id])
  if (!existing) throw new ApiError(404, '菜品不存在')
  const data = await prepareDishPayload(payload, { existing })

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE dish
       SET name = ?, emoji = ?, image_url = ?, flavor_id = ?, type_id = ?, difficulty = ?, spicy = ?,
           price = ?, kcal = ?, minutes = ?, time_text = ?, badge = ?, is_on_shelf = ?
       WHERE id = ?`,
      [
        data.name,
        data.emoji,
        data.imageUrl,
        data.flavorId,
        data.typeId,
        data.difficulty,
        data.spicy,
        data.price,
        data.kcal,
        data.minutes,
        data.timeText,
        data.badge,
        data.isOnShelf,
        id
      ]
    )
    await replaceDishRelations(conn, id, data)
  })
  return getDishById(id, { publicOnly: false })
}

export async function setDishShelfStatus(id, payload = {}) {
  const existing = await queryOne('SELECT * FROM dish WHERE id = ? LIMIT 1', [id])
  if (!existing) throw new ApiError(404, '菜品不存在')
  const value = payload.status ?? payload.isOnShelf ?? payload.onShelf
  const status = toBool(value)
  if (status === undefined) throw new ApiError(400, '请提供上架状态')
  await query('UPDATE dish SET is_on_shelf = ? WHERE id = ?', [status ? 1 : 0, id])
  return getDishById(id, { publicOnly: false })
}

export async function deleteDish(id) {
  const existing = await queryOne('SELECT id FROM dish WHERE id = ? LIMIT 1', [id])
  if (!existing) throw new ApiError(404, '菜品不存在')
  await query('DELETE FROM dish WHERE id = ?', [id])
}

/* 菜品库总览用：返回轻量菜品（含 id/名称/kcal/状态 等） */
export async function listDishesForAdmin(filters = {}) {
  return listDishes({ ...filters }, { publicOnly: false, defaultPageSize: 8 })
}
