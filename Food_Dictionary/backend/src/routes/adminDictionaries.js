import { Router } from 'express'
import { asyncHandler, ok } from '../utils/http.js'
import { requireAdmin, requireAdminWriter } from '../middleware/auth.js'
import { integer } from '../utils/validate.js'
import {
  adminCreateDictionaryItem,
  adminDeleteDictionaryItem,
  adminUpdateDictionaryItem,
  listAdminDictionaries,
  listDictionaryAssociatedDishes,
  reviewDictionaryItem
} from '../services/dictionaryService.js'

const router = Router()

router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const data = await listAdminDictionaries({
      dimension: req.query.dimension,
      status: req.query.status,
      keyword: req.query.keyword
    })
    return ok(res, data)
  })
)

router.post(
  '/',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const item = await adminCreateDictionaryItem(req.body || {})
    return ok(res, item, '已新增字典选项')
  })
)

router.get(
  '/:id/dishes',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '字典项编号', { min: 1 })
    const data = await listDictionaryAssociatedDishes(id)
    return ok(res, data)
  })
)

router.put(
  '/:id',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '字典项编号', { min: 1 })
    const item = await adminUpdateDictionaryItem(id, req.body || {})
    return ok(res, item, '字典选项已更新')
  })
)

router.delete(
  '/:id',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '字典项编号', { min: 1 })
    await adminDeleteDictionaryItem(id)
    return ok(res, null, '已删除该字典选项')
  })
)

for (const [path, action] of [
  ['approve', 'approve'],
  ['disable', 'disable'],
  ['enable', 'enable']
]) {
  router.post(
    `/:id/${path}`,
    requireAdminWriter,
    asyncHandler(async (req, res) => {
      const id = integer(req.params.id, '字典项编号', { min: 1 })
      const result = await reviewDictionaryItem(req.admin.id, id, action)
      return ok(res, result, result.message)
    })
  )
}

router.post(
  '/:id/reject',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '字典项编号', { min: 1 })
    const result = await reviewDictionaryItem(req.admin.id, id, 'reject', req.body?.reason)
    return ok(res, result, result.message)
  })
)

export default router
