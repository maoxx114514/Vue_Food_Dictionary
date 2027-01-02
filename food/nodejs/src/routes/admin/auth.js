// [文件说明] 后台登录、当前管理员与退出接口
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { query, queryOne } from '../../config/db.js'
import { ApiError, asyncHandler, ok } from '../../utils/response.js'
import { requireAdmin, signAdminToken } from '../../middleware/auth.js'
import { toAdmin } from '../../utils/mapper.js'

// 创建路由实例
const router = Router()

// 接口路由：POST /login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const username = String(req.body?.username ?? '').trim()
    const password = String(req.body?.password ?? '')
    if (!username) throw new ApiError(400, '请输入管理员账号')
    if (!password) throw new ApiError(400, '请输入密码')

    const row = await queryOne('SELECT * FROM admin_user WHERE username = ? LIMIT 1', [username])
    let matched = false
    try {
      matched = row ? bcrypt.compareSync(password, row.password_hash || '') : false
    } catch {
      matched = false
    }
    if (!row || !matched) throw new ApiError(400, '账号或密码不正确')
    if (!row.status) throw new ApiError(403, '该管理员账号已被停用')

    await query('UPDATE admin_user SET last_login_at = NOW() WHERE id = ?', [row.id])
    const fresh = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [row.id])
    return ok(res, { token: signAdminToken(fresh), admin: toAdmin(fresh) }, '登录成功')
  })
)

// 接口路由：GET /me
router.get(
  '/me',
  requireAdmin,
  asyncHandler(async (req, res) => ok(res, { admin: toAdmin(req.admin) }))
)

// 接口路由：POST /logout
router.post(
  '/logout',
  requireAdmin,
  asyncHandler(async (req, res) => ok(res, null, '已退出登录'))
)

export default router
