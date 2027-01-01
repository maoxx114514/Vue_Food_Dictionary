// [文件说明] 前台与后台图片上传路由
import { Router } from 'express'
import { requireAdmin, requireUser } from '../middleware/auth.js'
import { uploadImage } from '../middleware/upload.js'
import { ApiError, asyncHandler, ok } from '../utils/http.js'

// 上传成功后，把可直接访问的相对地址返回给前端
// 创建路由实例
const handler = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, '请选择要上传的图片')
  return ok(res, { url: `/uploads/${req.uploadMonth}/${req.file.filename}` }, '图片上传成功')
})

// 前台：登录用户上传食谱图片
// 创建路由实例
export const userUploadRoutes = Router()
userUploadRoutes.post('/image', requireUser, uploadImage, handler)

// 后台：管理员上传菜品图片
// 创建路由实例
export const adminUploadRoutes = Router()
adminUploadRoutes.post('/image', requireAdmin, uploadImage, handler)
