// 后台图片上传接口
import { Router } from 'express'
import { requireAdmin } from '../../middleware/auth.js'
import { uploadImage } from '../../middleware/upload.js'
import { ApiError, asyncHandler, ok } from '../../utils/response.js'

const router = Router()

// POST /api/admin/upload/image
router.post(
  '/image',
  requireAdmin,
  uploadImage,
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(400, '请选择要上传的图片')
    return ok(res, { url: `/uploads/${req.uploadMonth}/${req.file.filename}` }, '图片上传成功')
  })
)

export default router
