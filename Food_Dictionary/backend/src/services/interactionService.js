// [文件说明] 点赞、收藏与浏览记录业务
import { query, queryOne } from '../config/db.js'
import { ApiError } from '../utils/http.js'
import { getDishesByIds } from './dishService.js'

// 每人保留的浏览记录上限
const HISTORY_LIMIT = 10

// 校验菜品存在且已上架
async function assertOnShelfDish(dishId) {
  const id = Number(dishId)
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, '菜品编号不正确')
  const row = await queryOne('SELECT id FROM dish WHERE id = ? AND is_on_shelf = 1 LIMIT 1', [id])
  if (!row) throw new ApiError(404, '菜品不存在或已下架')
  return id
}

// 查询我的点赞、收藏和浏览记录
export async function listMyInteractions(userId) {
  const [likeRows, favRows, historyRows] = await Promise.all([
    query('SELECT dish_id FROM user_like WHERE user_id = ? ORDER BY created_at DESC, dish_id DESC', [userId]),
    query('SELECT dish_id FROM user_favorite WHERE user_id = ? ORDER BY created_at DESC, dish_id DESC', [userId]),
    query(
      `SELECT dish_id, viewed_at FROM user_browse_history
       WHERE user_id = ? ORDER BY viewed_at DESC, dish_id DESC LIMIT ?`,
      [userId, HISTORY_LIMIT]
    )
  ])

  const likeIds = likeRows.map((r) => r.dish_id)
  const favIds = favRows.map((r) => r.dish_id)
  const historyIds = historyRows.map((r) => r.dish_id)

  const [likes, favorites, historyDishes] = await Promise.all([
    getDishesByIds(likeIds),
    getDishesByIds(favIds),
    getDishesByIds(historyIds)
  ])
  const historyMap = new Map(historyDishes.map((d) => [d.id, d]))
  const history = []
  for (const row of historyRows) {
    const dish = historyMap.get(row.dish_id)
    if (dish) history.push({ dish, viewedAt: row.viewed_at })
  }
  return { likes, favorites, history }
}

// 切换菜品点赞状态
export async function toggleLike(userId, dishId) {
  const id = await assertOnShelfDish(dishId)
  const existing = await queryOne('SELECT user_id FROM user_like WHERE user_id = ? AND dish_id = ? LIMIT 1', [
    userId,
    id
  ])
  if (existing) {
    await query('DELETE FROM user_like WHERE user_id = ? AND dish_id = ?', [userId, id])
    return { dishId: id, liked: false, message: '已取消点赞' }
  }
  await query('INSERT INTO user_like (user_id, dish_id) VALUES (?, ?)', [userId, id])
  return { dishId: id, liked: true, message: '已点赞' }
}

// 切换菜品收藏状态
export async function toggleFavorite(userId, dishId) {
  const id = await assertOnShelfDish(dishId)
  const existing = await queryOne('SELECT user_id FROM user_favorite WHERE user_id = ? AND dish_id = ? LIMIT 1', [
    userId,
    id
  ])
  if (existing) {
    await query('DELETE FROM user_favorite WHERE user_id = ? AND dish_id = ?', [userId, id])
    return { dishId: id, favorited: false, message: '已取消收藏' }
  }
  await query('INSERT INTO user_favorite (user_id, dish_id) VALUES (?, ?)', [userId, id])
  return { dishId: id, favorited: true, message: '已收藏' }
}

// 记录一次浏览并裁剪到上限
export async function recordHistory(userId, dishId) {
  const id = await assertOnShelfDish(dishId)
  await query(
    `INSERT INTO user_browse_history (user_id, dish_id, viewed_at)
     VALUES (?, ?, NOW())
     ON DUPLICATE KEY UPDATE viewed_at = NOW()`,
    [userId, id]
  )
  const rows = await query(
    `SELECT dish_id FROM user_browse_history
     WHERE user_id = ? ORDER BY viewed_at DESC, dish_id DESC LIMIT ?`,
    [userId, HISTORY_LIMIT]
  )
  const keep = rows.map((r) => r.dish_id)
  if (keep.length) {
    const marks = keep.map(() => '?').join(',')
    await query(`DELETE FROM user_browse_history WHERE user_id = ? AND dish_id NOT IN (${marks})`, [
      userId,
      ...keep
    ])
  }
  return { dishId: id, recorded: true }
}

// 清空我的浏览记录
export async function clearHistory(userId) {
  await query('DELETE FROM user_browse_history WHERE user_id = ?', [userId])
  return { cleared: true }
}
