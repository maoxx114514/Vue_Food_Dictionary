import express from 'express'
import cors from 'cors'
import { env, uploadDir } from './config/env.js'
import { pingDb } from './config/db.js'
import { errorHandler } from './middleware/error.js'
import { ApiError, ok } from './utils/http.js'

import authRoutes from './routes/auth.js'
import dictionaryRoutes from './routes/dictionaries.js'
import dishRoutes from './routes/dishes.js'
import recipeRoutes from './routes/recipes.js'
import interactionRoutes from './routes/interactions.js'
import uploadRoutes from './routes/upload.js'
import adminAuthRoutes from './routes/adminAuth.js'
import adminDictionaryRoutes from './routes/adminDictionaries.js'
import adminDishRoutes from './routes/adminDishes.js'
import adminRecipeRoutes from './routes/adminRecipes.js'
import adminUserRoutes from './routes/adminUsers.js'
import adminAppUserRoutes from './routes/adminAppUsers.js'
import adminDashboardRoutes from './routes/adminDashboard.js'
import adminSettingRoutes from './routes/adminSettings.js'
import settingRoutes from './routes/settings.js'

export function createApp() {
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
  app.use('/uploads', express.static(uploadDir, { maxAge: '7d', fallthrough: true }))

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

  app.use('/api/auth', authRoutes)
  app.use('/api/dictionaries', dictionaryRoutes)
  app.use('/api/dishes', dishRoutes)
  app.use('/api/recipes', recipeRoutes)
  app.use('/api/interactions', interactionRoutes)
  app.use('/api/upload', uploadRoutes)
  app.use('/api/settings', settingRoutes)

  app.use('/api/admin/auth', adminAuthRoutes)
  app.use('/api/admin/dictionaries', adminDictionaryRoutes)
  app.use('/api/admin/dishes', adminDishRoutes)
  app.use('/api/admin/recipes', adminRecipeRoutes)
  app.use('/api/admin/users', adminUserRoutes)
  app.use('/api/admin/app-users', adminAppUserRoutes)
  app.use('/api/admin/dashboard', adminDashboardRoutes)
  app.use('/api/admin/settings', adminSettingRoutes)

  app.use((req, res, next) => {
    next(new ApiError(404, `接口不存在：${req.method} ${req.originalUrl}`))
  })
  app.use(errorHandler)

  return app
}
