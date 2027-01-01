// [文件说明] 前台点赞、收藏与浏览记录接口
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

// 创建路由实例
const router = Router()

// 接口路由：GET /me
router.get(
  '/me',
  requireUser,
  asyncHandler(async (req, res) => ok(res, await listMyInteractions(req.appUser.id)))
)

// 接口路由：POST /likes/:dishId/toggle
router.post(
  '/likes/:dishId/toggle',
  requireUser,
  asyncHandler(async (req, res) => {
    const dishId = integer(req.params.dishId, '菜品编号', { min: 1 })
    const data = await toggleLike(req.appUser.id, dishId)
    return ok(res, data, data.message)
  })
)

// 接口路由：POST /favorites/:dishId/toggle
router.post(
  '/favorites/:dishId/toggle',
  requireUser,
  asyncHandler(async (req, res) => {
    const dishId = integer(req.params.dishId, '菜品编号', { min: 1 })
    const data = await toggleFavorite(req.appUser.id, dishId)
    return ok(res, data, data.message)
  })
)

// 接口路由：POST /history
router.post(
  '/history',
  optionalUser,
  asyncHandler(async (req, res) => {
    if (!req.appUser) return ok(res, { recorded: false }, '登录后才能保存浏览记录')
    const dishId = integer(req.body?.dishId, '菜品编号', { min: 1 })
    return ok(res, await recordHistory(req.appUser.id, dishId))
  })
)

// 接口路由：DELETE /history
router.delete(
  '/history',
  requireUser,
  asyncHandler(async (req, res) => {
    await clearHistory(req.appUser.id)
    return ok(res, null, '浏览记录已清空')
  })
)

// 接口路由：ALL /*
router.all(
  '/*',
  asyncHandler(async () => {
    throw new ApiError(404, '交互接口不存在')
  })
)

export default router
