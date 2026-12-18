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

const router = Router()

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = await register(req.body || {})
    return ok(res, data, '注册成功')
  })
)

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = await login(req.body || {})
    return ok(res, data, '登录成功')
  })
)

router.get(
  '/me',
  requireUser,
  asyncHandler(async (req, res) => ok(res, { user: await getCurrentUser(req.appUser.id) }))
)

router.put(
  '/profile',
  requireUser,
  asyncHandler(async (req, res) => {
    const user = await updateProfile(req.appUser.id, req.body || {})
    return ok(res, { user }, '资料已更新')
  })
)

router.put(
  '/username',
  requireUser,
  asyncHandler(async (req, res) => {
    const user = await changeUsername(req.appUser.id, req.body || {})
    return ok(res, { user }, '用户名已修改')
  })
)

router.put(
  '/password',
  requireUser,
  asyncHandler(async (req, res) => {
    const data = await changePassword(req.appUser.id, req.body || {})
    return ok(res, data, data.message || '密码修改成功')
  })
)

router.get(
  '/password-question',
  asyncHandler(async (req, res) => {
    const data = await getPasswordQuestion(req.query.username)
    return ok(res, data)
  })
)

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
