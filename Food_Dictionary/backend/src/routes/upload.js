import { Router } from 'express'
import { asyncHandler, ok, ApiError } from '../utils/http.js'
import { requireUploader } from '../middleware/auth.js'
import { uploadFileUrl, uploadSingleImage } from '../middleware/upload.js'

const router = Router()

router.post(
  '/image',
  requireUploader,
  uploadSingleImage,
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(400, '请选择要上传的图片')
    const url = uploadFileUrl(req.file)
    return ok(
      res,
      {
        url,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mime: req.file.mimetype
      },
      '图片上传成功'
    )
  })
)

export default router
