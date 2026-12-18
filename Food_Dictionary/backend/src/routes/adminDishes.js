import { Router } from 'express'
import { asyncHandler, ok } from '../utils/http.js'
import { requireAdmin, requireAdminWriter } from '../middleware/auth.js'
import { integer } from '../utils/validate.js'
import {
  createDish,
  deleteDish,
  getDishById,
  listDishes,
  parseDishFilters,
  setDishShelfStatus,
  updateDish
} from '../services/dishService.js'

const router = Router()

router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const filters = parseDishFilters(req.query)
    const data = await listDishes(filters, { publicOnly: false, defaultPageSize: 8 })
    return ok(res, data)
  })
)

router.get(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    return ok(res, await getDishById(id, { publicOnly: false }))
  })
)

router.post(
  '/',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const dish = await createDish(req.body || {})
    return ok(res, dish, '菜品已保存')
  })
)

router.put(
  '/:id',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    const dish = await updateDish(id, req.body || {})
    return ok(res, dish, '菜品已更新')
  })
)

router.patch(
  '/:id/status',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    const dish = await setDishShelfStatus(id, req.body || {})
    return ok(res, dish, dish.isOnShelf ? '已上架' : '已下架')
  })
)

router.delete(
  '/:id',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    await deleteDish(id)
    return ok(res, null, '菜品已删除')
  })
)

export default router
