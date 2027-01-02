// [文件说明] 前台菜品列表与详情接口
import { Router } from 'express'
import { asyncHandler, ok } from '../../utils/response.js'
import { integer } from '../../utils/validate.js'
import { getDish, listDishes, parseFilters } from '../../services/dish.js'

// 创建路由实例
const router = Router()

// 接口路由：GET /
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filters = parseFilters(req.query)
    const data = await listDishes(filters, { publicOnly: true, defaultPageSize: 12 })
    return ok(res, data)
  })
)

// 接口路由：GET /:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '菜品编号', { min: 1 })
    const dish = await getDish(id, { publicOnly: true })
    return ok(res, dish)
  })
)

export default router
