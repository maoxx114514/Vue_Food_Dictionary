// 用户业务：注册、登录、密保、资料和密码
import bcrypt from 'bcryptjs'
import { query, queryOne } from '../config/db.js'
import { ApiError } from '../utils/response.js'
import { toUser } from '../utils/mapper.js'
import { assertPassword, assertUsername, normalizeAnswer, text } from '../utils/validate.js'
import { signUserToken } from '../middleware/auth.js'

// 密码加密强度
const BCRYPT_ROUNDS = 10
// 可选头像列表，第一个是默认头像
const AVATAR_OPTIONS = [
  '/icons/1f464.svg',
  '/icons/1f9d1-200d-1f373.svg',
  '/icons/1f60b.svg',
  '/icons/1f35c.svg',
  '/icons/1f371.svg',
  '/icons/1f345.svg',
  '/icons/1f957.svg',
  '/icons/1f35d.svg',
  '/icons/1f365.svg'
]
const DEFAULT_AVATAR = AVATAR_OPTIONS[0]

// 加密密码
function hash(value) {
  return bcrypt.hashSync(value, BCRYPT_ROUNDS)
}

// 检查明文密码和数据库里的加密密码是否一致
function verify(value, digest) {
  try {
    return bcrypt.compareSync(value, digest || '')
  } catch {
    return false
  }
}

// 昵称可以不传；传了就必须符合长度要求
function normalizeNickname(value) {
  if (value === undefined || value === null || value === '') return undefined
  return text(value, '昵称', { max: 12 })
}

// 注册新用户（包含密保问题）
export async function register(payload = {}) {
  const username = assertUsername(payload.username)
  const nickname = normalizeNickname(payload.nickname)
  if (!nickname) throw new ApiError(400, '请输入昵称')

  const password = assertPassword(payload.password, '密码')
  if (payload.confirmPassword !== undefined && payload.confirmPassword !== password) {
    throw new ApiError(400, '两次输入的密码不一致')
  }

  const securityQuestion = text(payload.securityQuestion, '密保问题', { max: 50 })
  const answerRaw = String(payload.securityAnswer ?? '').trim()
  if (!answerRaw) throw new ApiError(400, '请填写密保答案')
  if (Array.from(answerRaw).length > 50) throw new ApiError(400, '密保答案最多 50 个字')

  const existing = await queryOne('SELECT id FROM app_user WHERE username = ? LIMIT 1', [username])
  if (existing) throw new ApiError(409, '该账号已被使用，请换一个')

  let result
  try {
    result = await query(
      `INSERT INTO app_user
        (username, password_hash, nickname, avatar, security_question, security_answer_hash, status)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [username, hash(password), nickname, DEFAULT_AVATAR, securityQuestion, hash(normalizeAnswer(answerRaw))]
    )
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') throw new ApiError(409, '该账号已被使用，请换一个')
    throw err
  }

  const row = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [result.insertId])
  return { token: signUserToken(row), user: toUser(row) }
}

// 登录：核对账号密码后返回 token
export async function login(payload = {}) {
  const username = String(payload.username ?? '').trim()
  const password = String(payload.password ?? '')
  if (!username) throw new ApiError(400, '请输入用户名')
  if (!password) throw new ApiError(400, '请输入密码')

  const row = await queryOne('SELECT * FROM app_user WHERE username = ? LIMIT 1', [username])
  if (!row || !verify(password, row.password_hash)) throw new ApiError(400, '账号或密码不正确')
  if (!row.status) throw new ApiError(403, '该账号已被禁用，无法登录')
  return { token: signUserToken(row), user: toUser(row) }
}

// 根据用户名查询密保问题
export async function getQuestion(usernameRaw) {
  const username = String(usernameRaw ?? '').trim()
  if (!username) throw new ApiError(400, '请输入用户名')
  const row = await queryOne(
    'SELECT id, username, security_question FROM app_user WHERE username = ? LIMIT 1',
    [username]
  )
  if (!row) throw new ApiError(404, '账号不存在')
  return { username: row.username, securityQuestion: row.security_question }
}

// 通过密保答案重置密码
export async function resetPassword(payload = {}) {
  const username = String(payload.username ?? '').trim()
  if (!username) throw new ApiError(400, '请输入用户名')
  const answerRaw = String(payload.securityAnswer ?? '').trim()
  if (!answerRaw) throw new ApiError(400, '请输入密保答案')

  const newPassword = assertPassword(payload.newPassword, '新密码')
  if (payload.confirmPassword !== undefined && payload.confirmPassword !== newPassword) {
    throw new ApiError(400, '两次输入的新密码不一致')
  }

  const row = await queryOne('SELECT * FROM app_user WHERE username = ? LIMIT 1', [username])
  if (!row) throw new ApiError(404, '账号不存在')
  if (!row.security_question || !row.security_answer_hash) {
    throw new ApiError(400, '该账号未设置密保问题，无法通过密保找回密码')
  }
  if (!verify(normalizeAnswer(answerRaw), row.security_answer_hash)) {
    throw new ApiError(400, '密保答案不正确')
  }
  if (verify(newPassword, row.password_hash)) throw new ApiError(400, '新密码不能和原密码相同')

  await query('UPDATE app_user SET password_hash = ? WHERE id = ?', [hash(newPassword), row.id])
  return { message: '密码重置成功，请使用新密码登录' }
}

// 修改昵称或头像
export async function updateProfile(userId, payload = {}) {
  const row = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [userId])
  if (!row) throw new ApiError(404, '账号不存在')

  let nickname = row.nickname
  if (payload.nickname !== undefined) nickname = text(payload.nickname, '昵称', { max: 12 })

  let avatar = row.avatar || DEFAULT_AVATAR
  if (payload.avatar !== undefined) {
    avatar = text(payload.avatar, '头像', { max: 80 })
    if (!AVATAR_OPTIONS.includes(avatar)) throw new ApiError(400, '请选择预设头像')
  }

  await query('UPDATE app_user SET nickname = ?, avatar = ? WHERE id = ?', [nickname, avatar, userId])
  const updated = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [userId])
  return toUser(updated)
}

// 修改登录用户名
export async function changeUsername(userId, payload = {}) {
  const username = assertUsername(payload.newUsername ?? payload.username)
  const password = String(payload.password ?? payload.currentPassword ?? '')
  if (!password) throw new ApiError(400, '请输入当前密码')

  const row = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [userId])
  if (!row) throw new ApiError(404, '账号不存在')
  if (!verify(password, row.password_hash)) throw new ApiError(400, '当前密码不正确')
  if (row.username === username) throw new ApiError(400, '新用户名不能和当前用户名相同')

  const dup = await queryOne('SELECT id FROM app_user WHERE username = ? AND id <> ? LIMIT 1', [
    username,
    userId
  ])
  if (dup) throw new ApiError(409, '该用户名已被使用，请换一个')

  await query('UPDATE app_user SET username = ? WHERE id = ?', [username, userId])
  const updated = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [userId])
  return toUser(updated)
}

// 修改登录密码
export async function changePassword(userId, payload = {}) {
  const oldPassword = String(payload.oldPassword ?? payload.currentPassword ?? '')
  if (!oldPassword) throw new ApiError(400, '请输入原密码')
  const newPassword = assertPassword(payload.newPassword, '新密码')
  if (payload.confirmPassword !== undefined && payload.confirmPassword !== newPassword) {
    throw new ApiError(400, '两次输入的新密码不一致')
  }

  const row = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [userId])
  if (!row) throw new ApiError(404, '账号不存在')
  if (!verify(oldPassword, row.password_hash)) throw new ApiError(400, '原密码不正确')
  if (verify(newPassword, row.password_hash)) throw new ApiError(400, '新密码不能和原密码相同')

  await query('UPDATE app_user SET password_hash = ? WHERE id = ?', [hash(newPassword), row.id])
  return { message: '密码修改成功' }
}

// 获取当前登录用户
export async function getUser(userId) {
  const row = await queryOne('SELECT * FROM app_user WHERE id = ? LIMIT 1', [userId])
  if (!row) throw new ApiError(404, '账号不存在')
  return toUser(row)
}
