// 后台数据概览：只返回管理端用到的统计和分布
import { Router } from 'express'
import { query, queryOne } from '../../config/db.js'
import { asyncHandler, ok } from '../../utils/response.js'
import { requireAdmin } from '../../middleware/auth.js'

const router = Router()

// GET /api/admin/dashboard
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const [dishStats, dictRows, userStats, flavorRows, sceneRows] = await Promise.all([
      queryOne(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN is_on_shelf = 1 THEN 1 ELSE 0 END), 0) AS on_shelf
         FROM dish`
      ),
      query('SELECT dim, COUNT(*) AS count FROM dictionary_item GROUP BY dim'),
      queryOne('SELECT COUNT(*) AS total FROM app_user'),
      query(
        `SELECT di.id, di.name, di.sort_no, COUNT(DISTINCT d.id) AS count
         FROM dictionary_item di
         LEFT JOIN dish d ON d.flavor_id = di.id
         WHERE di.dim = 'flavors'
         GROUP BY di.id, di.name, di.sort_no
         ORDER BY di.sort_no ASC, di.id ASC`
      ),
      query(
        `SELECT di.id, di.name, di.sort_no, COUNT(DISTINCT ds.dish_id) AS count
         FROM dictionary_item di
         LEFT JOIN dish_scene ds ON ds.dictionary_item_id = di.id
         WHERE di.dim = 'scenes'
         GROUP BY di.id, di.name, di.sort_no
         ORDER BY di.sort_no ASC, di.id ASC`
      )
    ])

    const dictCounts = Object.fromEntries(dictRows.map((row) => [row.dim, Number(row.count || 0)]))
    return ok(res, {
      stats: {
        dishTotal: Number(dishStats?.total || 0),
        onShelfCount: Number(dishStats?.on_shelf || 0),
        flavorCount: dictCounts.flavors || 0,
        sceneCount: dictCounts.scenes || 0,
        appUserCount: Number(userStats?.total || 0)
      },
      flavorDistribution: flavorRows.map((row) => ({
        id: row.id,
        name: row.name,
        sort: row.sort_no,
        count: Number(row.count || 0)
      })),
      sceneDistribution: sceneRows.map((row) => ({
        id: row.id,
        name: row.name,
        sort: row.sort_no,
        count: Number(row.count || 0)
      }))
    })
  })
)

export default router
