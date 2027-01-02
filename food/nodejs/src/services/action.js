// 用户互动业务：点赞、收藏和浏览记录
import { query, queryOne } from '../config/db.js'
import { ApiError } from '../utils/response.js'
import { getDishes } from './dish.js'

// 每个用户最多保留 10 条浏览记录
const HISTORY_LIMIT = 10

// 确认菜品存在并且已上架
async function checkDish(dishId) {
  const id = Number(dishId)
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, '菜品编号不正确')

  const row = await queryOne('SELECT id FROM dish WHERE id = ? AND is_on_shelf = 1 LIMIT 1', [id])
  if (!row) throw new ApiError(404, '菜品不存在或已下架')
  return id
}

// 我的点赞、收藏和浏览记录
export async function listMine(userId) {
  const [likeRows, favoriteRows, historyRows] = await Promise.all([
    query('SELECT dish_id FROM user_like WHERE user_id = ? ORDER BY created_at DESC, dish_id DESC', [userId]),
    query('SELECT dish_id FROM user_favorite WHERE user_id = ? ORDER BY created_at DESC, dish_id DESC', [userId]),
    query(
      `SELECT dish_id, viewed_at FROM user_browse_history
       WHERE user_id = ? ORDER BY viewed_at DESC, dish_id DESC LIMIT ?`,
      [userId, HISTORY_LIMIT]
    )
  ])

  const [likes, favorites, historyDishes] = await Promise.all([
    getDishes(likeRows.map((row) => row.dish_id)),
    getDishes(favoriteRows.map((row) => row.dish_id)),
    getDishes(historyRows.map((row) => row.dish_id))
  ])

  // 给浏览记录补上菜品信息
  const dishMap = new Map(historyDishes.map((dish) => [dish.id, dish]))
  const history = []
  for (const row of historyRows) {
    const dish = dishMap.get(row.dish_id)
    if (dish) history.push({ dish, viewedAt: row.viewed_at })
  }

  return { likes, favorites, history }
}

// 点赞：已点过就取消，没点过就添加
export async function toggleLike(userId, dishId) {
  const id = await checkDish(dishId)
  const existing = await queryOne(
    'SELECT user_id FROM user_like WHERE user_id = ? AND dish_id = ? LIMIT 1',
    [userId, id]
  )

  if (existing) {
    await query('DELETE FROM user_like WHERE user_id = ? AND dish_id = ?', [userId, id])
    return { dishId: id, liked: false, message: '已取消点赞' }
  }

  await query('INSERT INTO user_like (user_id, dish_id) VALUES (?, ?)', [userId, id])
  return { dishId: id, liked: true, message: '已点赞' }
}

// 收藏：已收藏就取消，没收藏就添加
export async function toggleFavorite(userId, dishId) {
  const id = await checkDish(dishId)
  const existing = await queryOne(
    'SELECT user_id FROM user_favorite WHERE user_id = ? AND dish_id = ? LIMIT 1',
    [userId, id]
  )

  if (existing) {
    await query('DELETE FROM user_favorite WHERE user_id = ? AND dish_id = ?', [userId, id])
    return { dishId: id, favorited: false, message: '已取消收藏' }
  }

  await query('INSERT INTO user_favorite (user_id, dish_id) VALUES (?, ?)', [userId, id])
  return { dishId: id, favorited: true, message: '已收藏' }
}

// 记录一次浏览，只保留最近 10 条
export async function addHistory(userId, dishId) {
  const id = await checkDish(dishId)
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
  const keep = rows.map((row) => row.dish_id)
  if (keep.length) {
    const marks = keep.map(() => '?').join(',')
    await query(`DELETE FROM user_browse_history WHERE user_id = ? AND dish_id NOT IN (${marks})`, [
      userId,
      ...keep
    ])
  }
  return { dishId: id, recorded: true }
}

// 清空浏览记录
export async function clearHistory(userId) {
  await query('DELETE FROM user_browse_history WHERE user_id = ?', [userId])
  return { cleared: true }
}
