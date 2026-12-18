import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import multer from 'multer'
import { env, uploadDir } from '../config/env.js'
import { queryOne } from '../config/db.js'
import { ApiError } from '../utils/http.js'

const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const now = new Date()
    const month = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
    const dir = path.join(uploadDir, month)
    fs.mkdir(dir, { recursive: true }, (err) => cb(err || null, dir))
  },
  filename(req, file, cb) {
    const ext = MIME_EXT[file.mimetype] || path.extname(file.originalname || '').toLowerCase() || '.img'
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`)
  }
})

/* 图片大小上限来自系统设置 uploadLimit（MB），读取失败时回退 .env 的 UPLOAD_MAX_MB */
async function getUploadLimitMb() {
  try {
    const row = await queryOne("SELECT setting_value FROM sys_setting WHERE setting_key = 'uploadLimit' LIMIT 1")
    const n = Number(row?.setting_value)
    if (Number.isFinite(n) && n >= 1) return Math.min(50, Math.round(n))
  } catch {
    /* 忽略，使用环境变量兜底 */
  }
  return env.uploadMaxMb
}

function buildUploader(maxMb) {
  return multer({
    storage,
    limits: {
      fileSize: maxMb * 1024 * 1024,
      files: 1
    },
    fileFilter(req, file, cb) {
      if (!MIME_EXT[file.mimetype]) {
        return cb(new ApiError(400, '只支持 jpg / png / webp 格式的图片'))
      }
      cb(null, true)
    }
  })
}

/* 中间件：按当前系统设置动态限制图片大小 */
export async function uploadSingleImage(req, res, next) {
  let maxMb = env.uploadMaxMb
  try {
    maxMb = await getUploadLimitMb()
  } catch {
    /* 忽略 */
  }
  buildUploader(maxMb).single('file')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(400, `图片大小不能超过 ${maxMb} MB，请压缩后再上传`))
      }
      return next(err)
    }
    req.uploadLimitMb = maxMb
    return next()
  })
}

export function uploadFileUrl(file) {
  if (!file) return ''
  const relative = path.relative(uploadDir, file.path).split(path.sep).join('/')
  return `/uploads/${relative}`
}
