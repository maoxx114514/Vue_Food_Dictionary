// [文件说明] 点赞、收藏、浏览记录 Pinia 状态
import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'
import { interactionApi } from '../api/index.js'
import { normalizeDish } from '../utils/index.js'
import { useUserStore } from './user.js'

// 每人保留的浏览记录上限
const HISTORY_LIMIT = 10

// 取菜品名称
function nameOf(target) {
    if (!target) return ''
    return typeof target === 'string' ? target : target.name || ''
}

// 整理接口错误返回结果
function errorResult(err) {
    return { ok: false, message: err?.message || '操作失败，请稍后重试', needLogin: err?.status === 401 }
}

export const useInteractionStore = defineStore('interaction', () => {
    // 用户状态实例
    const user = useUserStore()
    // 点赞菜品列表
    const likes = ref([])
    // 收藏菜品列表
    const favorites = ref([])
    // 浏览记录列表
    const history = ref([])
    // 加载状态
    const loading = ref(false)
    // 错误信息
    const error = ref('')
    let loadedForToken = null

    // 按当前用户加载互动数据
    async function loadForUser(force = false) {
        if (loading.value) return
        if (!user.token) {
            likes.value = []
            favorites.value = []
            history.value = []
            loadedForToken = '__guest__'
            return
        }
        if (!force && loadedForToken === user.token) return
        loading.value = true
        error.value = ''
        try {
            const res = await interactionApi.mine()
            likes.value = (res?.likes || []).map(normalizeDish).filter(Boolean)
            favorites.value = (res?.favorites || []).map(normalizeDish).filter(Boolean)
            history.value = (res?.history || [])
                .filter((entry) => entry && entry.dish)
                .map((entry) => ({
                    name: entry.dish.name,
                    time: Date.parse(entry.viewedAt) || Date.now(),
                    dish: normalizeDish(entry.dish)
                }))
                .slice(0, HISTORY_LIMIT)
            loadedForToken = user.token
        } catch (err) {
            if (err?.status === 401) {
                likes.value = []
                favorites.value = []
                history.value = []
            } else {
                error.value = err?.message || '互动数据加载失败'
            }
        } finally {
            loading.value = false
        }
    }

    // 判断菜品是否已点赞
    function isLiked(target) {
        const name = nameOf(target)
        const id = typeof target === 'object' ? target?.id : null
        return likes.value.some((d) => (id && d.id === id) || d.name === name)
    }

    // 判断菜品是否已收藏
    function isFavorite(target) {
        const name = nameOf(target)
        const id = typeof target === 'object' ? target?.id : null
        return favorites.value.some((d) => (id && d.id === id) || d.name === name)
    }

    // 把菜品加入点赞列表
    function addToLikeList(dish) {
        const normalized = typeof dish === 'object' ? normalizeDish(dish) : null
        if (!normalized) return
        likes.value = [normalized, ...likes.value.filter((d) => d.id !== normalized.id && d.name !== normalized.name)]
    }

    // 从点赞列表移除菜品
    function removeFromLikeList(dish) {
        likes.value = likes.value.filter((d) => (dish?.id ? d.id !== dish.id : d.name !== nameOf(dish)))
    }

    // 切换菜品点赞状态
    async function toggleLike(dish) {
        if (!user.token) return { ok: false, needLogin: true, message: '请先登录' }
        const dishObj = typeof dish === 'object' ? dish : { name: nameOf(dish) }
        const dishId = dishObj.id
        if (!dishId) return { ok: false, message: '菜品信息不完整，无法点赞' }
        try {
            const res = await interactionApi.toggleLike(dishId)
            const liked = Boolean(res?.liked)
            if (liked) addToLikeList(dishObj)
            else removeFromLikeList(dishObj)
            return { ok: true, liked }
        } catch (err) {
            return errorResult(err)
        }
    }

    // 切换菜品收藏状态
    async function toggleFavorite(dish) {
        if (!user.token) return { ok: false, needLogin: true, message: '请先登录' }
        const dishObj = typeof dish === 'object' ? dish : { name: nameOf(dish) }
        const dishId = dishObj.id
        if (!dishId) return { ok: false, message: '菜品信息不完整，无法收藏' }
        try {
            const res = await interactionApi.toggleFavorite(dishId)
            const favorited = Boolean(res?.favorited)
            if (favorited) {
                const normalized = normalizeDish(dishObj)
                favorites.value = [
                    normalized,
                    ...favorites.value.filter((d) => d.id !== normalized.id && d.name !== normalized.name)
                ]
            } else {
                favorites.value = favorites.value.filter(
                    (d) => (dishObj.id ? d.id !== dishObj.id : d.name !== dishObj.name)
                )
            }
            return { ok: true, favorited }
        } catch (err) {
            return errorResult(err)
        }
    }

    // 记录一次浏览历史
    async function addHistory(dish) {
        if (!dish?.id || !user.token) return
        try {
            const res = await interactionApi.recordHistory(dish.id)
            if (res && res.recorded === false) return
            const normalized = normalizeDish(dish)
            history.value = [
                { name: normalized.name, time: Date.now(), dish: normalized },
                ...history.value.filter((item) => item.dish?.id !== normalized.id && item.name !== normalized.name)
            ].slice(0, HISTORY_LIMIT)
        } catch {

        }
    }

    // 清空我的浏览记录
    async function clearHistory() {
        if (!user.token) {
            history.value = []
            return { ok: true }
        }
        try {
            await interactionApi.clearHistory()
            history.value = []
            return { ok: true }
        } catch (err) {
            return errorResult(err)
        }
    }

    // 监听状态变化并刷新数据
    watch(
        () => user.token,
        () => {
            loadForUser(true)
        },
        { immediate: true }
    )

    // 点赞数量
    const likeCount = computed(() => likes.value.length)
    // 收藏数量
    const favoriteCount = computed(() => favorites.value.length)

    return {
        likes,
        favorites,
        history,
        loading,
        error,
        likeCount,
        favoriteCount,
        loadForUser,
        isLiked,
        isFavorite,
        toggleLike,
        toggleFavorite,
        addHistory,
        clearHistory
    }
})
