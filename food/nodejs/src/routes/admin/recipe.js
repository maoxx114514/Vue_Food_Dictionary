// [文件说明] 后台食谱审核接口
import { Router } from 'express'
import { ApiError, asyncHandler, ok } from '../utils/http.js'
import { requireAdmin } from '../middleware/auth.js'
import { integer } from '../utils/validate.js'
import {
  approveSubmission,
  deleteAdminRecipe,
  getSubmissionById,
  listAdminRecipes,
  rejectSubmission
} from '../services/recipeService.js'

// 创建路由实例
const router = Router()

// 接口路由：GET /
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const data = await listAdminRecipes({
      status: req.query.status,
      keyword: req.query.keyword,
      page: req.query.page,
      pageSize: req.query.pageSize
    })
    return ok(res, data)
  })
)

// 接口路由：GET /:id
router.get(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    const item = await getSubmissionById(id)
    if (!item) throw new ApiError(404, '食谱提交不存在')
    return ok(res, item)
  })
)

// 接口路由：POST /:id/approve
router.post(
  '/:id/approve',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    const result = await approveSubmission(req.admin.id, id)
    return ok(res, result, '审核通过，已写入菜品库')
  })
)

// 接口路由：POST /:id/reject
router.post(
  '/:id/reject',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    const item = await rejectSubmission(req.admin.id, id, req.body?.reason)
    return ok(res, item, '已驳回该食谱')
  })
)

// 接口路由：DELETE /:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    const item = await deleteAdminRecipe(id)
    return ok(res, item, '食谱提交已删除')
  })
)

export default router
