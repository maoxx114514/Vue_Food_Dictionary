// 后台管理员账号接口
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { query, queryOne } from '../../config/db.js'
import { ApiError, asyncHandler, ok } from '../../utils/response.js'
import { escapeLike, paginationFromQuery, toBool } from '../../utils/query.js'
import { requireAdmin } from '../../middleware/auth.js'
import { assertPassword, assertUsername, integer, text } from '../../utils/validate.js'
import { toAdmin } from '../../utils/mapper.js'

// 创建路由实例
const router = Router()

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
      where.push('(username LIKE ? OR display_name LIKE ?)')
      params.push(like, like)
    }
    if (req.query.status !== undefined && req.query.status !== '') {
      const status = toBool(req.query.status)
      if (status === undefined) throw new ApiError(400, '状态筛选不正确')
      where.push('status = ?')
      params.push(status ? 1 : 0)
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
    const countRow = await queryOne(`SELECT COUNT(*) AS total FROM admin_user ${whereSql}`, params)
    const rows = await query(
      `SELECT * FROM admin_user ${whereSql} ORDER BY id ASC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    )
    return ok(res, {
      items: rows.map((r) => ({ ...toAdmin(r), isSelf: r.id === req.admin.id })),
      total: Number(countRow?.total || 0),
      page,
      pageSize
    })
  })
)

// 接口路由：POST /
router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const body = req.body || {}
    const username = assertUsername(body.username)
    const password = assertPassword(body.password, '密码')
    const displayName = text(body.displayName ?? body.name ?? username, '显示名称', { max: 20 })
    const status = toBool(body.status, true) ? 1 : 0

    const dup = await queryOne('SELECT id FROM admin_user WHERE username = ? LIMIT 1', [username])
    if (dup) throw new ApiError(409, '该管理员账号已存在')
    const result = await query(
      `INSERT INTO admin_user (username, password_hash, display_name, status)
       VALUES (?, ?, ?, ?)`,
      [username, bcrypt.hashSync(password, 10), displayName, status]
    )
    const row = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [result.insertId])
    return ok(res, toAdmin(row), '管理员已新增')
  })
)

// 接口路由：PUT /:id
router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '管理员编号', { min: 1 })
    const row = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [id])
    if (!row) throw new ApiError(404, '管理员不存在')

    const body = req.body || {}
    const displayName = body.displayName !== undefined || body.name !== undefined
      ? text(body.displayName ?? body.name, '显示名称', { max: 20 })
      : row.display_name
    const status = body.status !== undefined ? (toBool(body.status) ? 1 : 0) : row.status
    if (id === req.admin.id && status === 0) throw new ApiError(400, '不能停用当前登录的管理员账号')

    await query('UPDATE admin_user SET display_name = ?, status = ? WHERE id = ?', [displayName, status, id])
    const fresh = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [id])
    return ok(res, toAdmin(fresh), '管理员已更新')
  })
)

// 接口路由：POST /:id/reset-password
router.post(
  '/:id/reset-password',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '管理员编号', { min: 1 })
    const row = await queryOne('SELECT id FROM admin_user WHERE id = ? LIMIT 1', [id])
    if (!row) throw new ApiError(404, '管理员不存在')
    const password = assertPassword(req.body?.password, '新密码')
    await query('UPDATE admin_user SET password_hash = ? WHERE id = ?', [bcrypt.hashSync(password, 10), id])
    return ok(res, null, '密码已重置')
  })
)

// 接口路由：DELETE /:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '管理员编号', { min: 1 })
    const row = await queryOne('SELECT id FROM admin_user WHERE id = ? LIMIT 1', [id])
    if (!row) throw new ApiError(404, '管理员不存在')
    if (id === req.admin.id) throw new ApiError(400, '不能删除当前登录的管理员账号')
    await query('DELETE FROM admin_user WHERE id = ?', [id])
    return ok(res, null, '管理员已删除')
  })
)

export default router
