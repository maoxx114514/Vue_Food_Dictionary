// [文件说明] 后台数据概览接口
import { Router } from 'express'
import { query, queryOne } from '../config/db.js'
import { asyncHandler, ok } from '../utils/http.js'
import { requireAdmin } from '../middleware/auth.js'
import { getDishesByIds } from '../services/dishService.js'

// 创建路由实例
const router = Router()

// 接口路由：GET /
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const [dishStats, dictStats, appUserStats, adminStats, recipeRows] = await Promise.all([
      queryOne(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN is_on_shelf = 1 THEN 1 ELSE 0 END), 0) AS on_shelf,
                COALESCE(SUM(CASE WHEN is_on_shelf = 0 THEN 1 ELSE 0 END), 0) AS off_shelf
         FROM dish`
      ),
      query("SELECT dim, COUNT(*) AS count FROM dictionary_item GROUP BY dim"),
      queryOne(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END), 0) AS enabled
         FROM app_user`
      ),
      queryOne(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END), 0) AS enabled
         FROM admin_user`
      ),
      query('SELECT status, COUNT(*) AS count FROM recipe_submission GROUP BY status')
    ])

    const recipeStats = { pending: 0, approved: 0, rejected: 0 }
    for (const r of recipeRows) {
      if (Object.prototype.hasOwnProperty.call(recipeStats, r.status)) recipeStats[r.status] = Number(r.count)
    }

    let flavorCount = 0
    let sceneCount = 0
    for (const r of dictStats) {
      if (r.dim === 'flavors') flavorCount = Number(r.count)
      if (r.dim === 'scenes') sceneCount = Number(r.count)
    }

    const [flavorRows, sceneRows] = await Promise.all([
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

    const latestIdRows = await query('SELECT id FROM dish ORDER BY id DESC LIMIT 6')
    const latestDishes = await getDishesByIds(
      latestIdRows.map((r) => r.id),
      { publicOnly: false }
    )

    return ok(res, {
      stats: {
        dishTotal: Number(dishStats?.total || 0),
        onShelfCount: Number(dishStats?.on_shelf || 0),
        offShelfCount: Number(dishStats?.off_shelf || 0),
        flavorCount,
        sceneCount,
        appUserCount: Number(appUserStats?.total || 0),
        appUserEnabledCount: Number(appUserStats?.enabled || 0),
        adminCount: Number(adminStats?.total || 0),
        adminEnabledCount: Number(adminStats?.enabled || 0),
        recipePending: recipeStats.pending,
        recipeApproved: recipeStats.approved,
        recipeRejected: recipeStats.rejected
      },
      flavorDistribution: flavorRows.map((r) => ({
        id: r.id,
        name: r.name,
        sort: r.sort_no,
        count: Number(r.count || 0)
      })),
      sceneDistribution: sceneRows.map((r) => ({
        id: r.id,
        name: r.name,
        sort: r.sort_no,
        count: Number(r.count || 0)
      })),
      latestDishes,
      recipeStats
    })
  })
)

export default router
