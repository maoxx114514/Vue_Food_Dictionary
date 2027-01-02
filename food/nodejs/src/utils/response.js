// 统一响应格式和错误处理
export class ApiError extends Error {
  constructor(status, message, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code ?? status
  }
}

// 成功：接口统一返回 { code: 0, message, data }
export function ok(res, data = null, message = 'ok') {
  return res.json({ code: 0, message, data })
}

// 失败：接口统一返回 { code, message, data: null }
export function fail(res, status, message, code = status) {
  return res.status(status).json({ code, message, data: null })
}

// 包装异步路由，出错时自动交给 errorHandler
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}
