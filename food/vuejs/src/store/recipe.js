// [文件说明] 我的食谱 Pinia 状态
import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { recipeApi } from '../api/index.js'
import { normalizeSubmission } from '../utils/index.js'
import { useUserStore } from './user.js'

// 食谱状态文字映射
const STATUS_LABELS = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回'
}

// 把审核状态转为中文
export function recipeStatusLabel(status) {
    return STATUS_LABELS[status] || '待审核'
}

export const useRecipeStore = defineStore('recipe', () => {
    // 用户状态实例
    const user = useUserStore()
    // 我的食谱列表
    const recipes = ref([])
    // 加载状态
    const loading = ref(false)
    // 是否已加载完成
    const loaded = ref(false)

    // 加载当前页列表数据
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

        } finally {
            loading.value = false
            loaded.value = true
        }
    }

    // 提交新食谱并加入列表
    async function addRecipe(payload) {
        const res = await recipeApi.create(payload)
        const recipe = normalizeSubmission(res)
        if (recipe) recipes.value.unshift(recipe)
        return recipe
    }

    // 更新食谱并同步列表
    async function updateRecipe(id, payload) {
        const res = await recipeApi.update(id, payload)
        const updated = normalizeSubmission(res)
        if (!updated) return null
        const index = recipes.value.findIndex((r) => r.id === id)
        if (index === -1) recipes.value.unshift(updated)
        else recipes.value.splice(index, 1, updated)
        return updated
    }

    // 删除食谱
    async function removeRecipe(id) {
        await recipeApi.remove(id)
        recipes.value = recipes.value.filter((r) => r.id !== id)
        return true
    }

    // 按编号获取食谱（没有则请求详情）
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

    // 监听状态变化并刷新数据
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
