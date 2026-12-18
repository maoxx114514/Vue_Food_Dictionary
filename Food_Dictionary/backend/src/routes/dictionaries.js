import { Router } from 'express'
import { ok, asyncHandler } from '../utils/http.js'
import { requireUser } from '../middleware/auth.js'
import {
  addCustomDictionaryItem,
  listApprovedGrouped,
  listPendingForUser
} from '../services/dictionaryService.js'

const router = Router()

/* 前台：已通过审核的字典（筛选 / 推荐 / 下拉使用） */
router.get(
  '/',
  asyncHandler(async (req, res) => ok(res, await listApprovedGrouped()))
)

/* 当前登录用户自己提交的、仍在待审核的选项 */
router.get(
  '/pending',
  requireUser,
  asyncHandler(async (req, res) => ok(res, await listPendingForUser(req.appUser.id)))
)

/* 前台新增自定义选项：进入待审核，审核通过后前台才能使用 */
router.post(
  '/custom',
  requireUser,
  asyncHandler(async (req, res) => {
    const item = await addCustomDictionaryItem(req.appUser.id, req.body || {})
    return ok(
      res,
      item,
      `「${item.name}」已提交审核，管理员通过后可在筛选和推荐中使用`
    )
  })
)

export default router
