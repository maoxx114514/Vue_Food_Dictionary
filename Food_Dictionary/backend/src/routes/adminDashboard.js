import { Router } from 'express'
import { query, queryOne } from '../config/db.js'
import { asyncHandler, ok } from '../utils/http.js'
import { requireAdmin } from '../middleware/auth.js'
import { getDishesByIds } from '../services/dishService.js'

const router = Router()

router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const [dishStats, categoryCount, appUserStats, adminStats, tagCount, recipeRows, dictRows] =
      await Promise.all([
        queryOne(
          `SELECT COUNT(*) AS total,
                  COALESCE(SUM(CASE WHEN is_on_shelf = 1 THEN 1 ELSE 0 END), 0) AS on_shelf,
                  COALESCE(SUM(CASE WHEN is_on_shelf = 0 THEN 1 ELSE 0 END), 0) AS off_shelf
           FROM dish`
        ),
        queryOne(
          "SELECT COUNT(*) AS count FROM dictionary_item WHERE dim = 'categories' AND status = 'approved'"
        ),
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
        queryOne('SELECT COUNT(*) AS count FROM tag'),
        query('SELECT status, COUNT(*) AS count FROM recipe_submission GROUP BY status'),
        query('SELECT dim, status, COUNT(*) AS count FROM dictionary_item GROUP BY dim, status')
      ])

    const recipeStats = { pending: 0, approved: 0, rejected: 0 }
    for (const r of recipeRows) {
      if (Object.prototype.hasOwnProperty.call(recipeStats, r.status)) {
        recipeStats[r.status] = Number(r.count)
      }
    }
    const dictionaryStats = { pending: 0, approved: 0, rejected: 0, disabled: 0 }
    let dictionaryTotal = 0
    for (const r of dictRows) {
      const n = Number(r.count)
      dictionaryTotal += n
      if (Object.prototype.hasOwnProperty.call(dictionaryStats, r.status)) {
        dictionaryStats[r.status] += n
      }
    }

    const categoryRows = await query(
      `SELECT di.id, di.name, di.sort, COUNT(DISTINCT dc.dish_id) AS count
       FROM dictionary_item di
       LEFT JOIN dish_category dc ON dc.dict_item_id = di.id
       WHERE di.dim = 'categories' AND di.status = 'approved'
       GROUP BY di.id, di.name, di.sort
       ORDER BY di.sort ASC, di.id ASC`
    )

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
        categoryCount: Number(categoryCount?.count || 0),
        appUserCount: Number(appUserStats?.total || 0),
        appUserEnabledCount: Number(appUserStats?.enabled || 0),
        adminCount: Number(adminStats?.total || 0),
        adminEnabledCount: Number(adminStats?.enabled || 0),
        tagCount: Number(tagCount?.count || 0),
        recipePending: recipeStats.pending,
        recipeApproved: recipeStats.approved,
        recipeRejected: recipeStats.rejected,
        dictionaryTotal,
        dictionaryPending: dictionaryStats.pending,
        dictionaryApproved: dictionaryStats.approved,
        dictionaryRejected: dictionaryStats.rejected,
        dictionaryDisabled: dictionaryStats.disabled
      },
      categoryDistribution: categoryRows.map((r) => ({
        id: r.id,
        name: r.name,
        sort: r.sort,
        count: Number(r.count || 0)
      })),
      latestDishes,
      recipeStats,
      dictionaryStats,
      dictionaryTotal
    })
  })
)

export default router
