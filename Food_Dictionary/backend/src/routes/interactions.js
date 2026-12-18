import { Router } from 'express'
import { asyncHandler, ok, ApiError } from '../utils/http.js'
import { optionalUser, requireUser } from '../middleware/auth.js'
import { integer } from '../utils/validate.js'
import {
  clearHistory,
  listMyInteractions,
  recordHistory,
  toggleFavorite,
  toggleLike
} from '../services/interactionService.js'

const router = Router()

router.get(
  '/me',
  requireUser,
  asyncHandler(async (req, res) => ok(res, await listMyInteractions(req.appUser.id)))
)

router.post(
  '/likes/:dishId/toggle',
  requireUser,
  asyncHandler(async (req, res) => {
    const dishId = integer(req.params.dishId, '菜品编号', { min: 1 })
    const data = await toggleLike(req.appUser.id, dishId)
    return ok(res, data, data.message)
  })
)

router.post(
  '/favorites/:dishId/toggle',
  requireUser,
  asyncHandler(async (req, res) => {
    const dishId = integer(req.params.dishId, '菜品编号', { min: 1 })
    const data = await toggleFavorite(req.appUser.id, dishId)
    return ok(res, data, data.message)
  })
)

/* 记录浏览：未登录时静默忽略（前台游客也能打开教学弹窗） */
router.post(
  '/history',
  optionalUser,
  asyncHandler(async (req, res) => {
    if (!req.appUser) return ok(res, { recorded: false }, '登录后才能保存浏览记录')
    const dishId = integer(req.body?.dishId, '菜品编号', { min: 1 })
    return ok(res, await recordHistory(req.appUser.id, dishId))
  })
)

router.delete(
  '/history',
  requireUser,
  asyncHandler(async (req, res) => {
    await clearHistory(req.appUser.id)
    return ok(res, null, '浏览记录已清空')
  })
)

/* 兼容：直接按菜品 id 清除/处理不合法的路径提示 */
router.all(
  '/*',
  asyncHandler(async () => {
    throw new ApiError(404, '交互接口不存在')
  })
)

export default router
