// [文件说明] 前台我的食谱（提交/修改/删除/查询）接口
import { Router } from 'express'
import { asyncHandler, ok } from '../utils/http.js'
import { requireUser } from '../middleware/auth.js'
import { integer } from '../utils/validate.js'
import {
  createSubmission,
  deleteMyRecipe,
  getMyRecipe,
  listMyRecipes,
  updateMyRecipe
} from '../services/recipeService.js'

// 创建路由实例
const router = Router()

// 接口路由：GET /mine
router.get(
  '/mine',
  requireUser,
  asyncHandler(async (req, res) => {
    const items = await listMyRecipes(req.appUser.id)
    return ok(res, { items })
  })
)

// 接口路由：GET /mine/:id
router.get(
  '/mine/:id',
  requireUser,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    return ok(res, await getMyRecipe(req.appUser.id, id))
  })
)

// 接口路由：POST /
router.post(
  '/',
  requireUser,
  asyncHandler(async (req, res) => {
    const item = await createSubmission(req.appUser.id, req.body || {})
    return ok(res, item, '食谱已提交审核')
  })
)

// 接口路由：PUT /:id
router.put(
  '/:id',
  requireUser,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    const item = await updateMyRecipe(req.appUser.id, id, req.body || {})
    return ok(res, item, '已重新提交审核')
  })
)

// 接口路由：DELETE /:id
router.delete(
  '/:id',
  requireUser,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    await deleteMyRecipe(req.appUser.id, id)
    return ok(res, null, '食谱已删除')
  })
)

export default router
