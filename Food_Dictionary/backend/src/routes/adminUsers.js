import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { query, queryOne } from '../config/db.js'
import { ApiError, asyncHandler, escapeLike, ok, paginationFromQuery, toBool } from '../utils/http.js'
import { requireAdmin, requireSuperAdmin } from '../middleware/auth.js'
import { assertPassword, assertUsername, integer, oneOf, text } from '../utils/validate.js'
import { toAdmin } from '../utils/mappers.js'

const router = Router()
const ADMIN_ROLES = ['super_admin', 'editor', 'guest']

async function countActiveSuperAdmins() {
  const row = await queryOne(
    "SELECT COUNT(*) AS count FROM admin_user WHERE role = 'super_admin' AND status = 1"
  )
  return Number(row?.count || 0)
}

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
    if (req.query.role) {
      if (!ADMIN_ROLES.includes(req.query.role)) throw new ApiError(400, '角色筛选不正确')
      where.push('role = ?')
      params.push(req.query.role)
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

router.post(
  '/',
  requireSuperAdmin,
  asyncHandler(async (req, res) => {
    const body = req.body || {}
    const username = assertUsername(body.username)
    const password = assertPassword(body.password, '密码')
    const displayName = text(body.displayName ?? body.name ?? username, '显示名称', { max: 20 })
    const role = oneOf(body.role, '角色', ADMIN_ROLES)
    const status = toBool(body.status, true) ? 1 : 0

    const dup = await queryOne('SELECT id FROM admin_user WHERE username = ? LIMIT 1', [username])
    if (dup) throw new ApiError(409, '该管理员账号已存在')
    const result = await query(
      `INSERT INTO admin_user (username, password_hash, display_name, role, status)
       VALUES (?, ?, ?, ?, ?)`,
      [username, bcrypt.hashSync(password, 10), displayName, role, status]
    )
    const row = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [result.insertId])
    return ok(res, toAdmin(row), '管理员已新增')
  })
)

router.put(
  '/:id',
  requireSuperAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '管理员编号', { min: 1 })
    const row = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [id])
    if (!row) throw new ApiError(404, '管理员不存在')

    const body = req.body || {}
    const displayName = body.displayName !== undefined || body.name !== undefined
      ? text(body.displayName ?? body.name, '显示名称', { max: 20 })
      : row.display_name
    const role = body.role !== undefined ? oneOf(body.role, '角色', ADMIN_ROLES) : row.role
    const status = body.status !== undefined ? (toBool(body.status) ? 1 : 0) : row.status

    if (id === req.admin.id && status === 0) throw new ApiError(400, '不能停用当前登录的管理员账号')
    if (id === req.admin.id && role !== 'super_admin') {
      throw new ApiError(400, '不能降级当前登录的超级管理员账号')
    }
    if (row.role === 'super_admin' && row.status && (role !== 'super_admin' || status === 0)) {
      const activeSupers = await countActiveSuperAdmins()
      if (activeSupers <= 1) throw new ApiError(400, '至少需要保留一个启用的超级管理员')
    }

    await query('UPDATE admin_user SET display_name = ?, role = ?, status = ? WHERE id = ?', [
      displayName,
      role,
      status,
      id
    ])
    const fresh = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [id])
    return ok(res, toAdmin(fresh), '管理员已更新')
  })
)

router.post(
  '/:id/reset-password',
  requireSuperAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '管理员编号', { min: 1 })
    const row = await queryOne('SELECT id FROM admin_user WHERE id = ? LIMIT 1', [id])
    if (!row) throw new ApiError(404, '管理员不存在')
    const password = assertPassword(req.body?.password, '新密码')
    await query('UPDATE admin_user SET password_hash = ? WHERE id = ?', [bcrypt.hashSync(password, 10), id])
    return ok(res, null, '密码已重置')
  })
)

router.delete(
  '/:id',
  requireSuperAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '管理员编号', { min: 1 })
    const row = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [id])
    if (!row) throw new ApiError(404, '管理员不存在')
    if (id === req.admin.id) throw new ApiError(400, '不能删除当前登录的管理员账号')
    if (row.role === 'super_admin' && row.status) {
      const activeSupers = await countActiveSuperAdmins()
      if (activeSupers <= 1) throw new ApiError(400, '至少需要保留一个启用的超级管理员')
    }
    await query('DELETE FROM admin_user WHERE id = ?', [id])
    return ok(res, null, '管理员已删除')
  })
)

export default router
