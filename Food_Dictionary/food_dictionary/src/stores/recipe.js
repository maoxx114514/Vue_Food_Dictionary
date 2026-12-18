import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { recipeApi } from '../api/recipe.js'
import { normalizeSubmission } from '../utils/normalize.js'
import { useUserStore } from './user.js'

/* ===================================================================
   用户上传的食谱（Pinia + 后端 /api/recipes/*）
   - 状态：pending 待审核 / approved 已通过 / rejected 已驳回（带 rejectReason）
   - 新上传 / 修改后重新提交 → 等待后台管理员审核
   - 审核通过后，后端会把食谱写入菜品库，前台「全部餐食」中可见
   =================================================================== */
export const RECIPE_PREFIX = 'fd_recipes_'

const STATUS_LABELS = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回'
}

export function recipeStatusLabel(status) {
    return STATUS_LABELS[status] || '待审核'
}

export const useRecipeStore = defineStore('recipe', () => {
    const user = useUserStore()
    const recipes = ref([])
    const loading = ref(false)
    const loaded = ref(false)

    async function load(force = false) {
        if (!user.token) {
            recipes.value = []
            loaded.value = true
            return
        }
        if (loading.value) return
        if (loaded.value && !force) return
        loading.value = true
        try {
            const res = await recipeApi.mine()
            const list = Array.isArray(res) ? res : res?.items || []
            recipes.value = list.map(normalizeSubmission).filter(Boolean)
        } catch {
            /* 加载失败时保留当前列表，页面可展示空状态 */
        } finally {
            loading.value = false
            loaded.value = true
        }
    }

    async function addRecipe(payload) {
        const res = await recipeApi.create(payload)
        const recipe = normalizeSubmission(res)
        if (recipe) recipes.value.unshift(recipe)
        return recipe
    }

    async function updateRecipe(id, payload) {
        const res = await recipeApi.update(id, payload)
        const updated = normalizeSubmission(res)
        if (!updated) return null
        const index = recipes.value.findIndex((r) => r.id === id)
        if (index === -1) recipes.value.unshift(updated)
        else recipes.value.splice(index, 1, updated)
        return updated
    }

    async function removeRecipe(id) {
        await recipeApi.remove(id)
        recipes.value = recipes.value.filter((r) => r.id !== id)
        return true
    }

    async function getRecipeById(id) {
        if (!id) return null
        let found = recipes.value.find((r) => String(r.id) === String(id))
        if (found) return found
        try {
            const res = await recipeApi.detail(id)
            found = normalizeSubmission(res?.submission || res)
            if (found) recipes.value.unshift(found)
            return found
        } catch {
            return null
        }
    }

    watch(
        () => user.token,
        () => {
            loaded.value = false
            load(true)
        },
        { immediate: true }
    )

    return {
        recipes,
        loading,
        loaded,
        load,
        addRecipe,
        updateRecipe,
        removeRecipe,
        getRecipeById
    }
})
