// [文件说明] 前台读取字典选项接口
import { Router } from 'express'
import { ok, asyncHandler } from '../../utils/response.js'
import { listPublic } from '../../services/dict.js'

// 创建路由实例
const router = Router()

// 接口路由：GET /
router.get(
  '/',
  asyncHandler(async (req, res) => ok(res, await listPublic()))
)

export default router
