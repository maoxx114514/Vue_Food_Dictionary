// Express 应用装配：EJS 页面、JSON 接口、静态资源和统一错误处理
import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { env, rootDir } from './config/env.js'
import { errorHandler } from './middleware/error.js'
import { ApiError } from './utils/response.js'
import pageRoutes from './routes/page.js'
import userRoutes from './routes/user/index.js'
import adminRoutes from './routes/admin/index.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')

  // 使用 EJS 模板渲染页面，模板放在项目根目录的 views 文件夹
  app.set('view engine', 'ejs')
  app.set('views', path.join(rootDir, 'views'))

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true)
        if (!env.corsOrigins.length || env.corsOrigins.includes(origin)) return callback(null, true)
        return callback(null, false)
      },
      credentials: true
    })
  )

  app.use(express.json({ limit: '2mb' }))
  app.use('/icons', express.static(path.join(rootDir, 'public/icons'), { maxAge: '7d', fallthrough: true }))
  app.use('/uploads', express.static(path.join(rootDir, 'uploads'), { maxAge: '7d', fallthrough: true }))

  // 页面路由（EJS）
  app.use('/', pageRoutes)

  // 接口路由（JSON）：admin 负责 /api/admin，user 负责 /api 前台接口
  app.use('/api/admin', adminRoutes)
  app.use('/api', userRoutes)

  // 没有匹配到的 /api 地址仍按 JSON 返回
  app.use('/api', (req, res, next) => {
    next(new ApiError(404, `接口不存在：${req.method} ${req.originalUrl}`))
  })

  // 其他地址走 EJS 错误页
  app.use((req, res, next) => {
    next(new ApiError(404, `页面不存在：${req.method} ${req.originalUrl}`))
  })
  app.use(errorHandler)

  return app
}
