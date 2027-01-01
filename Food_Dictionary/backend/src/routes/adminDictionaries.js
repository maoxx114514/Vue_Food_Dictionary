// [文件说明] 后台字典（口味/场景）管理接口
import { Router } from 'express'
import { asyncHandler, ok } from '../utils/http.js'
import { requireAdmin } from '../middleware/auth.js'
import { integer } from '../utils/validate.js'
import {
  adminCreateDictionaryItem,
  adminDeleteDictionaryItem,
  adminUpdateDictionaryItem,
  listAdminDictionaries,
  listDictionaryAssociatedDishes
} from '../services/dictionaryService.js'

// 创建路由实例
const router = Router()

// 接口路由：GET /
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const data = await listAdminDictionaries({
      dimension: req.query.dimension,
      keyword: req.query.keyword
    })
    return ok(res, data)
  })
)

// 接口路由：POST /
router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const item = await adminCreateDictionaryItem(req.body || {})
    return ok(res, item, '已新增字典选项')
  })
)

// 接口路由：GET /:id/dishes
router.get(
  '/:id/dishes',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '字典项编号', { min: 1 })
    const data = await listDictionaryAssociatedDishes(id)
    return ok(res, data)
  })
)

// 接口路由：PUT /:id
router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '字典项编号', { min: 1 })
    const item = await adminUpdateDictionaryItem(id, req.body || {})
    return ok(res, item, '字典选项已更新')
  })
)

// 接口路由：DELETE /:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '字典项编号', { min: 1 })
    await adminDeleteDictionaryItem(id)
    return ok(res, null, '已删除该字典选项')
  })
)

export default router
