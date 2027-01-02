// 后台菜品接口：增删改查和上下架
import { Router } from 'express'
import { asyncHandler, ok } from '../../utils/response.js'
import { requireAdmin } from '../../middleware/auth.js'
import { integer } from '../../utils/validate.js'
import {
  createDish,
  getDish,
  listDishes,
  parseFilters,
  removeDish,
  setDishStatus,
  updateDish
} from '../../services/dish.js'

const router = Router()

// GET /api/admin/dishes
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const filters = parseFilters(req.query)
    return ok(res, await listDishes(filters, { publicOnly: false, defaultPageSize: 8 }))
  })
)

// GET /api/admin/dishes/:id
router.get(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    return ok(res, await getDish(id, { publicOnly: false }))
  })
)

// POST /api/admin/dishes
router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    return ok(res, await createDish(req.body || {}), '菜品已保存')
  })
)

// PUT /api/admin/dishes/:id
router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    return ok(res, await updateDish(id, req.body || {}), '菜品已更新')
  })
)

// PATCH /api/admin/dishes/:id/status
router.patch(
  '/:id/status',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    const dish = await setDishStatus(id, req.body || {})
    return ok(res, dish, dish.isOnShelf ? '已上架' : '已下架')
  })
)

// DELETE /api/admin/dishes/:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    await removeDish(id)
    return ok(res, null, '菜品已删除')
  })
)

export default router
