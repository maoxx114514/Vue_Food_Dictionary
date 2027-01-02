// admin 路由汇总：负责后台管理项目使用的 JSON 接口
import { Router } from 'express'
import authRoutes from './auth.js'
import dashboardRoutes from './dashboard.js'
import dishRoutes from './dish.js'
import dictRoutes from './dict.js'
import recipeRoutes from './recipe.js'
import adminRoutes from './admin.js'
import userRoutes from './user.js'
import uploadRoutes from './upload.js'

const router = Router()

router.use('/auth', authRoutes)
router.use('/dashboard', dashboardRoutes)
router.use('/dishes', dishRoutes)
router.use('/dictionaries', dictRoutes)
router.use('/recipes', recipeRoutes)
router.use('/users', adminRoutes)
router.use('/app-users', userRoutes)
router.use('/upload', uploadRoutes)

export default router
