import { Router } from 'express'
import { ApiError, asyncHandler, ok } from '../utils/http.js'
import { requireAdmin, requireAdminWriter } from '../middleware/auth.js'
import { integer } from '../utils/validate.js'
import {
  approveSubmission,
  deleteAdminRecipe,
  getSubmissionById,
  listAdminRecipes,
  rejectSubmission
} from '../services/recipeService.js'

const router = Router()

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

router.post(
  '/:id/approve',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    const result = await approveSubmission(req.admin.id, id)
    return ok(res, result, '审核通过，已写入菜品库')
  })
)

router.post(
  '/:id/reject',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    const item = await rejectSubmission(req.admin.id, id, req.body?.reason)
    return ok(res, item, '已驳回该食谱')
  })
)

router.delete(
  '/:id',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    const item = await deleteAdminRecipe(id)
    return ok(res, item, '食谱提交已删除')
  })
)

export default router
