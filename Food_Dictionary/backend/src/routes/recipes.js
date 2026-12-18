import { Router } from 'express'
import { asyncHandler, ok } from '../utils/http.js'
import { requireUser } from '../middleware/auth.js'
import { integer } from '../utils/validate.js'
import {
  createSubmission,
  deleteMyRecipe,
  getMyRecipe,
  listMyRecipes,
  updateMyRecipe
} from '../services/recipeService.js'

const router = Router()

router.get(
  '/mine',
  requireUser,
  asyncHandler(async (req, res) => {
    const items = await listMyRecipes(req.appUser.id)
    return ok(res, { items })
  })
)

router.get(
  '/mine/:id',
  requireUser,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    return ok(res, await getMyRecipe(req.appUser.id, id))
  })
)

router.post(
  '/',
  requireUser,
  asyncHandler(async (req, res) => {
    const item = await createSubmission(req.appUser.id, req.body || {})
    return ok(res, item, '食谱已提交审核')
  })
)

router.put(
  '/:id',
  requireUser,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    const item = await updateMyRecipe(req.appUser.id, id, req.body || {})
    return ok(res, item, '已重新提交审核')
  })
)

router.delete(
  '/:id',
  requireUser,
  asyncHandler(async (req, res) => {
    const id = integer(req.params.id, '食谱编号', { min: 1 })
    await deleteMyRecipe(req.appUser.id, id)
    return ok(res, null, '食谱已删除')
  })
)

export default router
