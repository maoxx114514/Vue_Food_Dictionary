// [文件说明] Express 应用装配：跨域、静态资源、API 路由与统一错误处理
import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { env, rootDir } from './config/env.js'
import { pingDb } from './config/db.js'
import { errorHandler } from './middleware/error.js'
import { ApiError, ok } from './utils/http.js'

import authRoutes from './routes/auth.js'
import dictionaryRoutes from './routes/dictionaries.js'
import dishRoutes from './routes/dishes.js'
import recipeRoutes from './routes/recipes.js'
import interactionRoutes from './routes/interactions.js'
import { adminUploadRoutes, userUploadRoutes } from './routes/upload.js'

import adminAuthRoutes from './routes/adminAuth.js'
import adminDictionaryRoutes from './routes/adminDictionaries.js'
import adminDishRoutes from './routes/adminDishes.js'
import adminRecipeRoutes from './routes/adminRecipes.js'
import adminUserRoutes from './routes/adminUsers.js'
import adminAppUserRoutes from './routes/adminAppUsers.js'
import adminDashboardRoutes from './routes/adminDashboard.js'

// 创建 Express 应用实例，挂载中间件和全部路由
export function createApp() {
  // Express 实例
  const app = express()
  app.disable('x-powered-by')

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
  // 菜品图片等上传文件保存在 backend/uploads 下，通过 /uploads/... 访问
  app.use('/uploads', express.static(path.join(rootDir, 'uploads'), { maxAge: '7d', fallthrough: true }))

  app.get('/', (req, res) => {
    return ok(res, {
      name: 'Food Dictionary API',
      version: '1.0.0',
      health: '/api/health'
    })
  })

  app.get('/api/health', async (req, res) => {
    try {
      await pingDb()
      return ok(res, { status: 'ok', db: 'connected', time: new Date().toISOString() })
    } catch (err) {
      return res.status(503).json({
        code: 503,
        message: `数据库连接失败：${err.code || err.message}`,
        data: { status: 'error', db: 'disconnected' }
      })
    }
  })

  app.use('/api/auth', authRoutes) // 登录注册
  app.use('/api/dictionaries', dictionaryRoutes) // 分类、字典数据
  app.use('/api/dishes', dishRoutes) // 菜品
  app.use('/api/recipes', recipeRoutes) // 食谱
  app.use('/api/interactions', interactionRoutes) // 点赞收藏浏览记录
  app.use('/api/upload', userUploadRoutes) // 前台图片上传
  app.use('/api/admin/upload', adminUploadRoutes) // 后台图片上传
  app.use('/api/admin/auth', adminAuthRoutes)
  app.use('/api/admin/dictionaries', adminDictionaryRoutes)
  app.use('/api/admin/dishes', adminDishRoutes)
  app.use('/api/admin/recipes', adminRecipeRoutes)
  app.use('/api/admin/users', adminUserRoutes)
  app.use('/api/admin/app-users', adminAppUserRoutes)
  app.use('/api/admin/dashboard', adminDashboardRoutes) // 统计数据看板

  app.use((req, res, next) => {
    next(new ApiError(404, `接口不存在：${req.method} ${req.originalUrl}`))
  })
  app.use(errorHandler)

  return app
}
