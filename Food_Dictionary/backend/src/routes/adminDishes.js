// [文件说明] 后台菜品增删改查与上下架接口
import { Router } from 'express'
import { asyncHandler, ok } from '../utils/http.js'
import { requireAdmin } from '../middleware/auth.js'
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

// 创建路由实例
const router = Router()

// 接口路由：GET /
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const filters = parseDishFilters(req.query)
    const data = await listDishes(filters, { publicOnly: false, defaultPageSize: 8 })
    return ok(res, data)
  })
)

// 接口路由：GET /:id
router.get(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    return ok(res, await getDishById(id, { publicOnly: false }))
  })
)

// 接口路由：POST /
router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const dish = await createDish(req.body || {})
    return ok(res, dish, '菜品已保存')
  })
)

// 接口路由：PUT /:id
router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    const dish = await updateDish(id, req.body || {})
    return ok(res, dish, '菜品已更新')
  })
)

// 接口路由：PATCH /:id/status
router.patch(
  '/:id/status',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    const dish = await setDishShelfStatus(id, req.body || {})
    return ok(res, dish, dish.isOnShelf ? '已上架' : '已下架')
  })
)

// 接口路由：DELETE /:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    await deleteDish(id)
    return ok(res, null, '菜品已删除')
  })
)

export default router
