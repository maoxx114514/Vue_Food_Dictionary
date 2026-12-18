export class ApiError extends Error {
  constructor(status, message, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code ?? status
  }
}

export function ok(res, data = null, message = 'ok') {
  return res.json({ code: 0, message, data })
}

export function fail(res, status, message, code = status) {
  return res.status(status).json({ code, message, data: null })
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

export function toQueryList(value) {
  if (value == null) return []
  const raw = Array.isArray(value) ? value : [value]
  const out = []
  for (const part of raw) {
    String(part)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((s) => out.push(s))
  }
  return Array.from(new Set(out))
}

export function escapeLike(value) {
  return String(value ?? '').replace(/[\\%_]/g, '\\$&')
}

export function toInt(value, fallback, { min = -Infinity, max = Infinity } = {}) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  const i = Math.trunc(n)
  if (i < min || i > max) return fallback
  return i
}

export function toBool(value, fallback = undefined) {
  if (typeof value === 'boolean') return value
  if (value === 1 || value === '1' || value === 'true' || value === 'on') return true
  if (value === 0 || value === '0' || value === 'false' || value === 'off') return false
  return fallback
}

export function paginationFromQuery(queryObj, { defaultPageSize = 10, maxPageSize = 100 } = {}) {
  const page = toInt(queryObj.page, 1, { min: 1 })
  const pageSize = toInt(queryObj.pageSize, defaultPageSize, { min: 1, max: maxPageSize })
  return { page, pageSize, offset: (page - 1) * pageSize }
}
