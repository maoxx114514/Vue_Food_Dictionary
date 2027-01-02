// [文件说明] JWT 签发与前台、后台登录校验中间件
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { queryOne } from '../config/db.js'
import { ApiError, asyncHandler } from '../utils/response.js'

// 签发前台用户 token
export function signUserToken(user) {
  return jwt.sign({ sub: user.id, typ: 'user' }, env.jwtSecret, { expiresIn: env.jwtUserExpires })
}

// 签发后台管理员 token
export function signAdminToken(admin) {
  return jwt.sign({ sub: admin.id, typ: 'admin' }, env.jwtSecret, { expiresIn: env.jwtAdminExpires })
}

// 从请求头读取 token
function readToken(req) {
  const header = req.headers.authorization || ''
  const match = /^Bearer\s+(.+)$/i.exec(header)
  return match ? match[1].trim() : ''
}

// 校验 token 并取出载荷
function verifyToken(token) {
  if (!token) return null
  try {
    return jwt.verify(token, env.jwtSecret)
  } catch {
    throw new ApiError(401, '登录已失效，请重新登录')
  }
}

// 根据 token 查找有效的后台/前台用户
async function resolveUser(payload) {
  if (!payload || payload.typ !== 'user') throw new ApiError(401, '登录类型不正确，请重新登录')
  const user = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [payload.sub])
  if (!user) throw new ApiError(401, '账号不存在，请重新登录')
  if (!user.status) throw new ApiError(403, '该账号已被禁用，无法登录')
  return user
}

// 根据 token 查找有效的管理员
async function resolveAdmin(payload) {
  if (!payload || payload.typ !== 'admin') throw new ApiError(401, '登录类型不正确，请重新登录')
  const admin = await queryOne('SELECT * FROM admin_user WHERE id = ? LIMIT 1', [payload.sub])
  if (!admin) throw new ApiError(401, '管理员账号不存在，请重新登录')
  if (!admin.status) throw new ApiError(403, '管理员账号已被停用')
  return admin
}

// 前台登录校验中间件
export const requireUser = asyncHandler(async (req, res, next) => {
  const token = readToken(req)
  if (!token) throw new ApiError(401, '请先登录')
  const payload = verifyToken(token)
  req.appUser = await resolveUser(payload)
  next()
})

// 后台登录校验中间件
export const requireAdmin = asyncHandler(async (req, res, next) => {
  const token = readToken(req)
  if (!token) throw new ApiError(401, '请先登录后台')
  const payload = verifyToken(token)
  req.admin = await resolveAdmin(payload)
  next()
})

// 可选登录校验中间件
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
    // 游客访问时忽略无效 token
  }
  next()
})
