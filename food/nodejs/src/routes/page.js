// EJS 页面路由：只负责给浏览器渲染后端自己的页面
import { Router } from 'express'
import { pingDb } from '../config/db.js'

const router = Router()

// GET /：渲染后端首页，顺便显示数据库连接状态
router.get('/', async (req, res) => {
  let db = '未连接'
  try {
    await pingDb()
    db = '已连接'
  } catch {}
  res.render('home', {
    title: '一日食光 · Node.js 后端',
    db,
    year: new Date().getFullYear()
  })
})

export default router
