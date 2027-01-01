// [文件说明] 前台注册、登录、资料修改、密保与密码接口
import { Router } from 'express'
import { asyncHandler, ok, ApiError } from '../utils/http.js'
import { requireUser } from '../middleware/auth.js'
import {
  changePassword,
  changeUsername,
  getCurrentUser,
  getPasswordQuestion,
  login,
  register,
  resetPassword,
  updateProfile
} from '../services/userService.js'

// 创建路由实例
const router = Router()

// 接口路由：POST /register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = await register(req.body || {})
    return ok(res, data, '注册成功')
  })
)

// 接口路由：POST /login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = await login(req.body || {})
    return ok(res, data, '登录成功')
  })
)

// 接口路由：GET /me
router.get(
  '/me',
  requireUser,
  asyncHandler(async (req, res) => ok(res, { user: await getCurrentUser(req.appUser.id) }))
)

// 接口路由：PUT /profile
router.put(
  '/profile',
  requireUser,
  asyncHandler(async (req, res) => {
    const user = await updateProfile(req.appUser.id, req.body || {})
    return ok(res, { user }, '资料已更新')
  })
)

// 接口路由：PUT /username
router.put(
  '/username',
  requireUser,
  asyncHandler(async (req, res) => {
    const user = await changeUsername(req.appUser.id, req.body || {})
    return ok(res, { user }, '用户名已修改')
  })
)

// 接口路由：PUT /password
router.put(
  '/password',
  requireUser,
  asyncHandler(async (req, res) => {
    const data = await changePassword(req.appUser.id, req.body || {})
    return ok(res, data, data.message || '密码修改成功')
  })
)

// 接口路由：GET /password-question
router.get(
  '/password-question',
  asyncHandler(async (req, res) => {
    const data = await getPasswordQuestion(req.query.username)
    return ok(res, data)
  })
)

// 接口路由：POST /reset-password
router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const body = req.body || {}
    if (!body.username) throw new ApiError(400, '请输入用户名')
    const data = await resetPassword(body)
    return ok(res, data, data.message || '密码重置成功')
  })
)

export default router
