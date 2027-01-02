// 查询参数工具：把前端传来的字符串转换成数组、数字、布尔值和分页参数

// 把逗号分隔或重复的参数转成去重后的数组
export function toQueryList(value) {
  if (value == null) return []
  const raw = Array.isArray(value) ? value : [value]
  return [...new Set(raw
    .flatMap((part) => String(part).split(',').map((s) => s.trim()))
    .filter(Boolean))]
}

// 转义 SQL LIKE 中的 %、_ 和反斜杠
export function escapeLike(value) {
  return String(value ?? '').replace(/[\\%_]/g, '\\$&')
}

// 把参数转为整数，失败时返回默认值
function toInt(value, fallback, { min = -Infinity, max = Infinity } = {}) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  const i = Math.trunc(n)
  return i < min || i > max ? fallback : i
}

// 把 1/0、true/false、on/off 转成布尔值
export function toBool(value, fallback = undefined) {
  if (typeof value === 'boolean') return value
  if ([1, '1', 'true', 'on'].includes(value)) return true
  if ([0, '0', 'false', 'off'].includes(value)) return false
  return fallback
}

// 解析页码和每页条数（pageSize 最大 100）
export function paginationFromQuery(queryObj, { defaultPageSize = 10, maxPageSize = 100 } = {}) {
  const page = toInt(queryObj.page, 1, { min: 1 })
  const pageSize = toInt(queryObj.pageSize, defaultPageSize, { min: 1, max: maxPageSize })
  return { page, pageSize, offset: (page - 1) * pageSize }
}
