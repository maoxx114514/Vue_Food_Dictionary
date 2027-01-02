// [文件说明] 图片上传中间件：multer 存盘，限 jpg/png/webp 与 5MB
import multer from 'multer'
import fs from 'node:fs'
import path from 'node:path'
import { rootDir } from '../config/env.js'
import { ApiError } from '../utils/response.js'

// 只允许这三种常见图片格式，单张最大 5MB
// 单张图片大小上限（5MB）
const MAX_SIZE = 5 * 1024 * 1024
// 允许的图片 MIME 类型
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
// 允许的图片扩展名
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp']

// 按月保存到 nodejs/uploads/YYYYMM/，随机文件名防止重名
// 图片保存路径和文件名生成规则
const storage = multer.diskStorage({
  destination(req, file, cb) {
    const now = new Date()
    const month = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
    const dir = path.join(rootDir, 'uploads', month)
    fs.mkdirSync(dir, { recursive: true })
    req.uploadMonth = month
    cb(null, dir)
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase()
    const random = Math.random().toString(36).slice(2, 10)
    cb(null, `${Date.now()}_${random}${ext}`)
  }
})

// multer 上传实例（限制类型和大小）
const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase()
    if (!ALLOWED_TYPES.includes(file.mimetype) || !ALLOWED_EXT.includes(ext)) {
      return cb(new ApiError(400, '只支持 jpg / jpeg / png / webp 格式的图片'))
    }
    cb(null, true)
  }
})

// 统一把 multer 的错误转成前端能直接显示的提示
// 保存上传文件并返回图片地址
export function uploadImage(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next()
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(400, '图片大小不能超过 5MB'))
    }
    if (err instanceof multer.MulterError) return next(new ApiError(400, '图片上传失败，请重试'))
    next(err)
  })
}
