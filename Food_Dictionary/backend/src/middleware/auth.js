import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { queryOne } from '../config/db.js'
import { ApiError, asyncHandler } from '../utils/http.js'

export function signUserToken(user) {
  return jwt.sign({ sub: user.id, typ: 'user' }, env.jwtSecret, { expiresIn: env.jwtUserExpires })
}

export function signAdminToken(admin) {
  return jwt.sign({ sub: admin.id, typ: 'admin', role: admin.role }, env.jwtSecret, {
    expiresIn: env.jwtAdminExpires
  })
}

function readToken(req) {
  const header = req.headers.authorization || ''
  const match = /^Bearer\s+(.+)$/i.exec(header)
  return match ? match[1].trim() : ''
}

function verifyToken(token) {
  if (!token) return null
  try {
    return jwt.verify(token, env.jwtSecret)
  } catch {
    throw new ApiError(401, '登录已失效，请重新登录')
  }
}

async function resolveUser(payload) {
  if (!payload || payload.typ !== 'user') throw new ApiError(401, '登录类型不正确，请重新登录')
  const user = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [payload.sub])
  if (!user) throw new ApiError(401, '账号不存在，请重新登录')
  if (!user.status) throw new ApiError(403, '该账号已被禁用，无法登录')
  return user
}

async function resolveAdmin(payload) {
  if (!payload || payload.typ !== 'admin') throw new ApiError(401, '登录类型不正确，请重新登录')
  const admin = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [payload.sub])
  if (!admin) throw new ApiError(401, '管理员账号不存在，请重新登录')
  if (!admin.status) throw new ApiError(403, '管理员账号已被停用')
  return admin
}

export const requireUser = asyncHandler(async (req, res, next) => {
  const token = readToken(req)
  if (!token) throw new ApiError(401, '请先登录')
  const payload = verifyToken(token)
  req.appUser = await resolveUser(payload)
  next()
})

export const requireAdmin = asyncHandler(async (req, res, next) => {
  const token = readToken(req)
  if (!token) throw new ApiError(401, '请先登录后台')
  const payload = verifyToken(token)
  req.admin = await resolveAdmin(payload)
  next()
})

export const requireAdminWriter = asyncHandler(async (req, res, next) => {
  const token = readToken(req)
  if (!token) throw new ApiError(401, '请先登录后台')
  const payload = verifyToken(token)
  req.admin = await resolveAdmin(payload)
  if (!['super_admin', 'editor'].includes(req.admin.role)) {
    throw new ApiError(403, '当前管理员角色为只读，不能执行此操作')
  }
  next()
})

export const requireSuperAdmin = asyncHandler(async (req, res, next) => {
  const token = readToken(req)
  if (!token) throw new ApiError(401, '请先登录后台')
  const payload = verifyToken(token)
  req.admin = await resolveAdmin(payload)
  if (req.admin.role !== 'super_admin') {
    throw new ApiError(403, '只有超级管理员可以执行此操作')
  }
  next()
})

/* 上传接口：前台用户和后台管理员（editor / super_admin）都可以上传图片 */
export const requireUploader = asyncHandler(async (req, res, next) => {
  const token = readToken(req)
  if (!token) throw new ApiError(401, '请先登录后再上传图片')
  const payload = verifyToken(token)
  if (!payload) throw new ApiError(401, '请先登录后再上传图片')
  if (payload.typ === 'user') {
    req.uploader = { type: 'user', user: await resolveUser(payload) }
  } else if (payload.typ === 'admin') {
    const admin = await resolveAdmin(payload)
    if (admin.role === 'guest') throw new ApiError(403, '当前管理员角色为只读，不能上传图片')
    req.uploader = { type: 'admin', admin }
  } else {
    throw new ApiError(401, '登录类型不正确，请重新登录')
  }
  next()
})

/* 可选登录：带上合法 token 时解析用户，没带或失效时不报错 */
export const optionalUser = asyncHandler(async (req, res, next) => {
  const token = readToken(req)
  if (!token) return next()
  try {
    const payload = verifyToken(token)
    if (payload && payload.typ === 'user') {
      const user = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [payload.sub])
      if (user && user.status) req.appUser = user
    }
  } catch {
    // 可选登录失败时忽略
  }
  next()
})
