// user 路由汇总：负责 vuejs 前台使用的 JSON 接口
import { Router } from 'express'
import { pingDb } from '../../config/db.js'
import { ok } from '../../utils/response.js'
import authRoutes from './auth.js'
import dictRoutes from './dict.js'
import dishRoutes from './dish.js'
import recipeRoutes from './recipe.js'
import actionRoutes from './action.js'
import uploadRoutes from './upload.js'

const router = Router()

// GET /api/health：检查服务是否正常、数据库是否连接
router.get('/health', async (req, res) => {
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

// 前台接口
router.use('/auth', authRoutes)
router.use('/dictionaries', dictRoutes)
router.use('/dishes', dishRoutes)
router.use('/recipes', recipeRoutes)
router.use('/interactions', actionRoutes)
router.use('/upload', uploadRoutes)

export default router
