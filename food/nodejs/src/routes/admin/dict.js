// 后台标签接口：口味和场景的新增、查询、修改、删除
import { Router } from 'express'
import { asyncHandler, ok } from '../../utils/response.js'
import { requireAdmin } from '../../middleware/auth.js'
import { integer } from '../../utils/validate.js'
import { createItem, listAdmin, relatedDishes, removeItem, updateItem } from '../../services/dict.js'

const router = Router()

// GET /api/admin/dictionaries
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const data = await listAdmin({
      dimension: req.query.dimension,
      keyword: req.query.keyword
    })
    return ok(res, data)
  })
)

// POST /api/admin/dictionaries
router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    return ok(res, await createItem(req.body || {}), '标签已新增')
  })
)

// GET /api/admin/dictionaries/:id/dishes
router.get(
  '/:id/dishes',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '标签编号', { min: 1 })
    return ok(res, await relatedDishes(id))
  })
)

// PUT /api/admin/dictionaries/:id
router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '标签编号', { min: 1 })
    return ok(res, await updateItem(id, req.body || {}), '标签已更新')
  })
)

// DELETE /api/admin/dictionaries/:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '标签编号', { min: 1 })
    await removeItem(id)
    return ok(res, null, '标签已删除')
  })
)

export default router
