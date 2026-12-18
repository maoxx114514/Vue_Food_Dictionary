import { Router } from 'express'
import { query, queryOne } from '../config/db.js'
import { ApiError, asyncHandler, ok, toBool } from '../utils/http.js'
import { requireAdmin, requireAdminWriter } from '../middleware/auth.js'
import { toSetting } from '../utils/mappers.js'

const router = Router()

/* 系统仅保留 4 项真实生效的设置：
   siteName 站点名称 / slogan 首页标语 / showKcal 前台显示热量 / uploadLimit 图片大小上限(MB) */
export const SETTING_KEYS = ['siteName', 'slogan', 'showKcal', 'uploadLimit']

const KEY_RULES = {
  siteName: { label: '站点名称', max: 20 },
  slogan: { label: '首页标语', max: 40 },
  showKcal: { label: '前台显示热量' },
  uploadLimit: { label: '图片大小上限(MB)', min: 1, max: 20, integer: true }
}

function validateSetting(key, raw) {
  const rule = KEY_RULES[key]
  if (!rule) throw new ApiError(400, '该设置项已停用，仅支持：站点名称 / 首页标语 / 前台显示热量 / 图片大小上限')

  if (key === 'showKcal') {
    const flag = toBool(raw)
    if (flag === undefined) throw new ApiError(400, `「${rule.label}」需要布尔值（开 / 关）`)
    return { label: rule.label, value: flag ? 'true' : 'false' }
  }

  if (key === 'uploadLimit') {
    const n = Number(raw)
    if (!Number.isFinite(n) || !Number.isInteger(n)) {
      throw new ApiError(400, `「${rule.label}」需要填写整数（1~20）`)
    }
    if (n < rule.min || n > rule.max) {
      throw new ApiError(400, `「${rule.label}」需在 ${rule.min}~${rule.max} 之间`)
    }
    return { label: rule.label, value: String(n) }
  }

  const value = String(raw ?? '').trim()
  if (!value) throw new ApiError(400, `「${rule.label}」不能为空`)
  if (Array.from(value).length > rule.max) {
    throw new ApiError(400, `「${rule.label}」最多 ${rule.max} 个字`)
  }
  return { label: rule.label, value }
}

router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const rows = await query('SELECT * FROM sys_setting ORDER BY sort ASC, setting_key ASC')
    return ok(res, { items: rows.map(toSetting) })
  })
)

router.put(
  '/:key',
  requireAdminWriter,
  asyncHandler(async (req, res) => {
    const key = String(req.params.key || '').trim()
    const row = await queryOne('SELECT * FROM sys_setting WHERE setting_key = ? LIMIT 1', [key])
    if (!row) throw new ApiError(404, '设置项不存在')
    if (!SETTING_KEYS.includes(key)) throw new ApiError(400, '该设置项已停用')

    const { value } = validateSetting(key, req.body?.value)

    await query('UPDATE sys_setting SET setting_value = ?, updated_at = NOW() WHERE setting_key = ?', [
      value,
      key
    ])
    const fresh = await queryOne('SELECT * FROM sys_setting WHERE setting_key = ? LIMIT 1', [key])
    return ok(res, toSetting(fresh), '设置已保存')
  })
)

export default router
