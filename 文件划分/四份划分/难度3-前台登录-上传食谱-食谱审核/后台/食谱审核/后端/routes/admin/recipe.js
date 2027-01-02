// 后台食谱审核接口
import { Router } from 'express'
import { asyncHandler, ok } from '../../utils/response.js'
import { requireAdmin } from '../../middleware/auth.js'
import { integer } from '../../utils/validate.js'
import { approveRecipe, getRecipe, listAdmin, rejectRecipe, removeRecipe } from '../../services/recipe.js'

const router = Router()

// GET /api/admin/recipes
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const data = await listAdmin({
      status: req.query.status,
      keyword: req.query.keyword,
      page: req.query.page,
      pageSize: req.query.pageSize
    })
    return ok(res, data)
  })
)

// GET /api/admin/recipes/:id
router.get(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    return ok(res, await getRecipe(id))
  })
)

// POST /api/admin/recipes/:id/approve
router.post(
  '/:id/approve',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    return ok(res, await approveRecipe(req.admin.id, id), '审核通过，已写入菜品库')
  })
)

// POST /api/admin/recipes/:id/reject
router.post(
  '/:id/reject',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    return ok(res, await rejectRecipe(req.admin.id, id), '已驳回该食谱')
  })
)

// DELETE /api/admin/recipes/:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    return ok(res, await removeRecipe(id), '食谱记录已删除')
  })
)

export default router
