import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'
import { interactionApi } from '../api/interaction.js'
import { normalizeDish } from '../utils/normalize.js'
import { useUserStore } from './user.js'

/* ===================================================================
   点赞 / 收藏 / 最近浏览（Pinia + 后端 /api/interactions/*）
   - 需要登录：登录后由后端按用户维度存储
   - likes / favorites：菜品对象数组（兼容按 name 或对象判断）
   - history：[{ name, time, dish }]，最多 10 条，由后端去重排序
   =================================================================== */
const HISTORY_LIMIT = 10

function nameOf(target) {
    if (!target) return ''
    return typeof target === 'string' ? target : target.name || ''
}

function errorResult(err) {
    return { ok: false, message: err?.message || '操作失败，请稍后重试', needLogin: err?.status === 401 }
}

export const useInteractionStore = defineStore('interaction', () => {
    const user = useUserStore()
    const likes = ref([])
    const favorites = ref([])
    const history = ref([])
    const loading = ref(false)
    const error = ref('')
    let loadedForToken = null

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

    function isLiked(target) {
        const name = nameOf(target)
        const id = typeof target === 'object' ? target?.id : null
        return likes.value.some((d) => (id && d.id === id) || d.name === name)
    }

    function isFavorite(target) {
        const name = nameOf(target)
        const id = typeof target === 'object' ? target?.id : null
        return favorites.value.some((d) => (id && d.id === id) || d.name === name)
    }

    function addToLikeList(dish) {
        const normalized = typeof dish === 'object' ? normalizeDish(dish) : null
        if (!normalized) return
        likes.value = [normalized, ...likes.value.filter((d) => d.id !== normalized.id && d.name !== normalized.name)]
    }

    function removeFromLikeList(dish) {
        likes.value = likes.value.filter((d) => (dish?.id ? d.id !== dish.id : d.name !== nameOf(dish)))
    }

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

    /* 打开教程时记录浏览历史（未登录不记录，失败静默） */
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
            /* 浏览历史失败不影响看教程 */
        }
    }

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

    watch(
        () => user.token,
        () => {
            loadForUser(true)
        },
        { immediate: true }
    )

    const likeCount = computed(() => likes.value.length)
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
