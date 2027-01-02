// 我的食谱状态：列表、提交、修改、删除和按编号获取
import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { recipeApi } from '../api/recipe.js'
import { normalizeRecipe } from '../utils/format.js'
import { useUserStore } from './user.js'

// 审核状态对应的中文
const STATUS = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回'
}

export const statusText = (status) => STATUS[status] || '待审核'

export const useRecipeStore = defineStore('recipe', () => {
    const user = useUserStore()
    const recipes = ref([])
    const loading = ref(false)
    const loaded = ref(false)

    // 加载当前用户的食谱；没有登录时清空列表
    async function load(force = false) {
        if (!user.token) {
            recipes.value = []
            loaded.value = true
            return
        }
        if (loading.value || (loaded.value && !force)) return
        loading.value = true
        try {
            const res = await recipeApi.list()
            const list = Array.isArray(res) ? res : res?.items || []
            recipes.value = list.map(normalizeRecipe).filter(Boolean)
        } catch {} finally {
            loading.value = false
            loaded.value = true
        }
    }

    // 新增食谱，成功后放到列表最前面
    async function add(payload) {
        const recipe = normalizeRecipe(await recipeApi.create(payload))
        if (recipe) recipes.value.unshift(recipe)
        return recipe
    }

    // 修改食谱，同时更新列表中的那一项
    async function update(id, payload) {
        const recipe = normalizeRecipe(await recipeApi.update(id, payload))
        if (!recipe) return null
        const index = recipes.value.findIndex((item) => item.id === id)
        if (index === -1) recipes.value.unshift(recipe)
        else recipes.value.splice(index, 1, recipe)
        return recipe
    }

    // 删除食谱
    async function remove(id) {
        await recipeApi.remove(id)
        recipes.value = recipes.value.filter((item) => item.id !== id)
        return true
    }

    // 先查本地列表，找不到再请求详情
    async function get(id) {
        if (!id) return null
        const found = recipes.value.find((item) => String(item.id) === String(id))
        if (found) return found
        try {
            const res = await recipeApi.detail(id)
            const recipe = normalizeRecipe(res?.submission || res)
            if (recipe) recipes.value.unshift(recipe)
            return recipe
        } catch {
            return null
        }
    }

    // 登录用户变化时重新加载食谱
    watch(() => user.token, () => {
        loaded.value = false
        load(true)
    }, { immediate: true })

    return { recipes, loading, loaded, load, add, update, remove, get }
})
