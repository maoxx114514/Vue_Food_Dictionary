import { Router } from 'express'
import { query } from '../config/db.js'
import { asyncHandler, ok } from '../utils/http.js'

const router = Router()

/* 前台公开读取的 4 项站点设置（不需要登录） */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const rows = await query(
      "SELECT setting_key, setting_value FROM sys_setting WHERE setting_key IN ('siteName','slogan','showKcal','uploadLimit')"
    )
    const map = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]))
    const uploadLimit = Number(map.uploadLimit)
    return ok(res, {
      siteName: map.siteName || '一日食光',
      slogan: map.slogan || '今天吃什么？',
      showKcal: String(map.showKcal ?? 'true').toLowerCase() === 'true',
      uploadLimit: Number.isFinite(uploadLimit) && uploadLimit > 0 ? uploadLimit : 10
    })
  })
)

export default router
