// 请求参数校验：检查通过就返回整理好的值，不通过就抛出 400 错误
import { ApiError } from './response.js'

// 文本：去掉首尾空格，并检查长度
export function text(value, label, { min = 1, max = 200, required = true, defaultValue = '' } = {}) {
  if (value == null || value === '') {
    if (!required) return defaultValue
    throw new ApiError(400, `${label}不能为空`)
  }
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new ApiError(400, `${label}格式不正确`)
  }
  const str = String(value).trim()
  const length = Array.from(str).length
  if (required && length < min) throw new ApiError(400, `${label}不能为空`)
  if (length > max) throw new ApiError(400, `${label}最多 ${max} 个字`)
  return str
}

// 整数：必须是数字且在指定范围内
export function integer(value, label, { min = -Infinity, max = Infinity, required = true, defaultValue } = {}) {
  if (value == null || value === '') {
    if (!required) return defaultValue
    throw new ApiError(400, `请填写${label}`)
  }
  const n = Number(value)
  if (!Number.isFinite(n) || !Number.isInteger(n)) throw new ApiError(400, `${label}必须是整数`)
  if (n < min || n > max) throw new ApiError(400, `${label}需在 ${min}~${max} 之间`)
  return n
}

// 字符串数组：例如食材、步骤、小贴士
export function stringArray(value, label, { minItems = 0, maxItems = 100, maxLength = 50 } = {}) {
  if (value == null) value = []
  if (!Array.isArray(value)) throw new ApiError(400, `${label}格式不正确`)

  const out = []
  for (const raw of value) {
    if (raw == null) continue
    const item = typeof raw === 'object' ? (raw.name ?? raw.text ?? raw.content ?? '') : raw
    const str = String(item).trim()
    if (!str) continue
    if (Array.from(str).length > maxLength) throw new ApiError(400, `${label}中单项最多 ${maxLength} 个字`)
    out.push(str)
  }
  if (out.length < minItems) throw new ApiError(400, `${label}至少填写 ${minItems} 项`)
  if (out.length > maxItems) throw new ApiError(400, `${label}最多填写 ${maxItems} 项`)
  return out
}

// 食材数组：统一整理成 { name, amount, text }
export function materialsArray(value, label = '所需食材', { minItems = 1, maxItems = 50 } = {}) {
  if (value == null) value = []
  if (!Array.isArray(value)) throw new ApiError(400, `${label}格式不正确`)

  const out = []
  for (const item of value) {
    let name = ''
    let amount = ''
    let rawText = ''

    if (item && typeof item === 'object') {
      name = String(item.name ?? '').trim()
      amount = String(item.amount ?? '').trim()
      rawText = `${name} ${amount}`.trim()
    } else if (item != null) {
      rawText = String(item).trim()
      if (!rawText) continue
      const match = rawText.match(/^(.+?)\s+(.+)$/)
      name = match ? match[1].trim() : rawText
      amount = match ? match[2].trim() : ''
    }

    if (!name) continue
    if (Array.from(name).length > 60) throw new ApiError(400, `${label}中食材名称最多 60 个字`)
    if (Array.from(amount).length > 30) throw new ApiError(400, `${label}中用量最多 30 个字`)
    out.push({ name, amount, text: rawText })
  }

  if (out.length < minItems) throw new ApiError(400, `${label}至少填写 ${minItems} 项`)
  if (out.length > maxItems) throw new ApiError(400, `${label}最多填写 ${maxItems} 项`)
  return out
}

// 用户名：2~16 位，只能是中文、字母、数字和下划线
export function assertUsername(value) {
  const username = String(value ?? '').trim()
  if (!username) throw new ApiError(400, '请输入用户名')
  const len = Array.from(username).length
  if (len < 2 || len > 16) throw new ApiError(400, '用户名长度需为 2~16 位')
  if (!/^[A-Za-z0-9_\u4e00-\u9fa5]+$/.test(username)) {
    throw new ApiError(400, '用户名只能包含中文、字母、数字和下划线')
  }
  return username
}

// 密码：至少 6 位
export function assertPassword(value, label = '密码', { required = true } = {}) {
  if (value == null || value === '') {
    if (!required) return ''
    throw new ApiError(400, `请输入${label}`)
  }
  const password = String(value)
  if (Array.from(password).length < 6) throw new ApiError(400, `${label}太短了，至少需要 6 位`)
  return password
}

// 密保答案：去掉首尾空格并转成小写
export function normalizeAnswer(value) {
  return String(value ?? '').trim().toLowerCase()
}
