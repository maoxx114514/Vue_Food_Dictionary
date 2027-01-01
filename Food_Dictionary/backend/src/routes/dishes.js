// [文件说明] 前台菜品列表与详情接口
import { Router } from 'express'
import { asyncHandler, ok } from '../utils/http.js'
import { integer } from '../utils/validate.js'
import { getDishById, listDishes, parseDishFilters } from '../services/dishService.js'

// 创建路由实例
const router = Router()

// 接口路由：GET /
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filters = parseDishFilters(req.query)
    const data = await listDishes(filters, { publicOnly: true, defaultPageSize: 12 })
    return ok(res, data)
  })
)

// 接口路由：GET /:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    const dish = await getDishById(id, { publicOnly: true })
    return ok(res, dish)
  })
)

export default router
