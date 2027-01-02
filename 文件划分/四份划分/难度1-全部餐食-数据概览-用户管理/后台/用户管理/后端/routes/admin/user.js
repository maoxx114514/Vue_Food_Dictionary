// 后台注册用户接口（接口地址仍是 /app-users）
import { Router } from 'express'
import { query, queryOne, withTransaction } from '../../config/db.js'
import { ApiError, asyncHandler, ok } from '../../utils/response.js'
import { escapeLike, paginationFromQuery, toBool } from '../../utils/query.js'
import { requireAdmin } from '../../middleware/auth.js'
import { integer } from '../../utils/validate.js'
import { toUser } from '../../utils/mapper.js'

// 创建路由实例
const router = Router()

// 把前台用户行转为后台显示对象
function mapAppUserAdmin(row) {
  const user = toUser(row)
  return {
    ...user,
    enabled: Boolean(row.status),
    uploadedCount: Number(row.uploaded_count || 0)
  }
}

// 接口路由：GET /
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = paginationFromQuery(req.query, { defaultPageSize: 10, maxPageSize: 100 })
    const where = []
    const params = []
    const keyword = String(req.query.keyword ?? '').trim()
    if (keyword) {
      const like = `%${escapeLike(keyword)}%`
      where.push('(u.username LIKE ? OR u.nickname LIKE ?)')
      params.push(like, like)
    }
    if (req.query.status !== undefined && req.query.status !== '') {
      const status = toBool(req.query.status)
      if (status === undefined) throw new ApiError(400, '状态筛选不正确')
      where.push('u.status = ?')
      params.push(status ? 1 : 0)
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
    const countRow = await queryOne(`SELECT COUNT(*) AS total FROM app_user u ${whereSql}`, params)
    const rows = await query(
      `SELECT u.*,
              (SELECT COUNT(*) FROM recipe_submission rs WHERE rs.submitter_user_id = u.id) AS uploaded_count
       FROM app_user u ${whereSql}
       ORDER BY u.id ASC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    )
    return ok(res, {
      items: rows.map(mapAppUserAdmin),
      total: Number(countRow?.total || 0),
      page,
      pageSize
    })
  })
)

// 接口路由：GET /:id
router.get(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '用户编号', { min: 1 })
    const row = await queryOne(
      `SELECT u.*,
              (SELECT COUNT(*) FROM recipe_submission rs WHERE rs.submitter_user_id = u.id) AS uploaded_count
       FROM app_user u WHERE u.id = ? LIMIT 1`,
      [id]
    )
    if (!row) throw new ApiError(404, '前台用户不存在')
    const recipes = await query(
      `SELECT id, name, status, created_at AS submitted_at, reviewed_at, reject_reason, approved_dish_id
       FROM recipe_submission WHERE submitter_user_id = ?
       ORDER BY submitted_at DESC, id DESC`,
      [id]
    )
    const stats = { total: recipes.length, pending: 0, approved: 0, rejected: 0 }
    for (const r of recipes) {
      if (Object.prototype.hasOwnProperty.call(stats, r.status)) stats[r.status] += 1
    }
    return ok(res, {
      user: mapAppUserAdmin(row),
      uploadedRecipes: recipes.map((r) => ({
        id: r.id,
        name: r.name,
        status: r.status,
        submittedAt: r.submitted_at,
        reviewedAt: r.reviewed_at || null,
        rejectReason: r.reject_reason || '',
        approvedDishId: r.approved_dish_id ?? null
      })),
      stats
    })
  })
)

// 接口路由：PATCH /:id/status
router.patch(
  '/:id/status',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '用户编号', { min: 1 })
    const row = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [id])
    if (!row) throw new ApiError(404, '前台用户不存在')
    const status = toBool(req.body?.status ?? req.body?.enabled)
    if (status === undefined) throw new ApiError(400, '请提供账号状态')
    await query('UPDATE app_user SET status = ? WHERE id = ?', [status ? 1 : 0, id])
    const fresh = await queryOne(
      `SELECT u.*,
              (SELECT COUNT(*) FROM recipe_submission rs WHERE rs.submitter_user_id = u.id) AS uploaded_count
       FROM app_user u WHERE u.id = ? LIMIT 1`,
      [id]
    )
    return ok(res, mapAppUserAdmin(fresh), status ? '已启用该前台用户' : '已禁用该前台用户')
  })
)

// 接口路由：DELETE /:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '用户编号', { min: 1 })
    const user = await queryOne('SELECT id, username FROM app_user WHERE id = ? LIMIT 1', [id])
    if (!user) throw new ApiError(404, '前台用户不存在')

    const result = await withTransaction(async (conn) => {
      const [keptRows] = await conn.query(
        `SELECT COUNT(*) AS count
         FROM recipe_submission rs
         JOIN dish d ON rs.approved_dish_id = d.id
         WHERE rs.submitter_user_id = ?`,
        [id]
      )
      const [subDel] = await conn.query('DELETE FROM recipe_submission WHERE submitter_user_id = ?', [id])
      const [userDel] = await conn.query('DELETE FROM app_user WHERE id = ?', [id])
      return {
        deletedSubmissions: Number(subDel.affectedRows || 0),
        deletedUser: Number(userDel.affectedRows || 0),
        keptDishes: Number(keptRows?.[0]?.count || 0)
      }
    })

    return ok(
      res,
      { id, username: user.username, ...result },
      `已删除用户「${user.username}」，保留 ${result.keptDishes} 道菜品`
    )
  })
)

export default router
