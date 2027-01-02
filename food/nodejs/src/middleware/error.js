// 404 与全局错误处理：接口返回 JSON，页面返回 EJS 错误页
import { ApiError, fail } from '../utils/response.js'

// 根据请求地址决定返回 JSON 还是 EJS 页面
function respond(req, res, status, message, code = status) {
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    return fail(res, status, message, code)
  }
  return res.status(status).render('error', {
    title: `${status} · 页面出错了`,
    status,
    message
  })
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  if (err instanceof ApiError) {
    return respond(req, res, err.status, err.message, err.code)
  }

  if (err && (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400))) {
    return respond(req, res, 400, '请求体格式不正确，请检查 JSON')
  }

  if (err && err.type === 'entity.too.large') {
    return respond(req, res, 413, '请求体过大')
  }

  if (err && err.code === 'ER_DUP_ENTRY') {
    return respond(req, res, 409, '数据已存在，请勿重复提交')
  }
  if (err && (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED')) {
    return respond(req, res, 409, '该数据正在被其他内容使用，无法删除')
  }
  if (err && (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW')) {
    return respond(req, res, 400, '关联的数据不存在，请刷新后重试')
  }
  if (err && err.code === 'ER_DATA_TOO_LONG') {
    return respond(req, res, 400, '提交的内容过长，请精简后再试')
  }
  if (err && err.code === 'ECONNREFUSED') {
    return respond(req, res, 503, '数据库未启动或连接失败，请检查 MySQL 配置')
  }

  console.error('[server error]', err)
  return respond(req, res, 500, '服务器内部错误，请稍后再试')
}
