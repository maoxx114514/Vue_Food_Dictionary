import { ApiError, fail } from '../utils/http.js'

export function notFound(req, res) {
  return fail(res, 404, `接口不存在：${req.method} ${req.originalUrl}`)
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  if (err instanceof ApiError) {
    return fail(res, err.status, err.message, err.code)
  }

  if (err && err.name === 'MulterError') {
    const map = {
      LIMIT_FILE_SIZE: '图片大小超过限制，请压缩后再上传',
      LIMIT_UNEXPECTED_FILE: '上传字段不正确，请使用 file 字段上传图片',
      LIMIT_FILE_COUNT: '一次只能上传一张图片',
      LIMIT_PART_COUNT: '上传内容过多',
      LIMIT_FIELD_COUNT: '上传字段过多',
      LIMIT_FIELD_VALUE: '上传字段内容过长',
      LIMIT_FIELD_KEY: '上传字段名称过长'
    }
    return fail(res, 400, map[err.code] || '图片上传失败，请重试')
  }

  if (err && (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400))) {
    return fail(res, 400, '请求体格式不正确，请检查 JSON')
  }

  if (err && err.type === 'entity.too.large') {
    return fail(res, 413, '请求体过大，图片请走上传接口')
  }

  if (err && err.code === 'ER_DUP_ENTRY') {
    return fail(res, 409, '数据已存在，请勿重复提交')
  }
  if (err && (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED')) {
    return fail(res, 409, '该数据正在被其他内容使用，无法删除')
  }
  if (err && (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW')) {
    return fail(res, 400, '关联的数据不存在，请刷新后重试')
  }
  if (err && err.code === 'ER_DATA_TOO_LONG') {
    return fail(res, 400, '提交的内容过长，请精简后再试')
  }
  if (err && err.code === 'ECONNREFUSED') {
    return fail(res, 503, '数据库未启动或连接失败，请检查 MySQL（端口 3308）')
  }

  console.error('[server error]', err)
  return fail(res, 500, '服务器内部错误，请稍后再试')
}
