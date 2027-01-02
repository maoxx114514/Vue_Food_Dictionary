// 用户互动状态：点赞、收藏和浏览记录
import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { actionApi } from '../api/action.js'
import { normalizeDish } from '../utils/format.js'
import { useUserStore } from './user.js'

// 浏览记录最多保留 10 条
const HISTORY_LIMIT = 10

export const useActionStore = defineStore('action', () => {
    const user = useUserStore()
    // 点赞、收藏、浏览记录列表
    const likes = ref([])
    const favorites = ref([])
    const history = ref([])
    // 记录上次加载数据时使用的 token，避免重复请求
    let loadedForToken = null
    let loading = false

    // 下面几个小工具：统一取名称、补成对象、判断是否存在、添加和删除
    const nameOf = (dish) => typeof dish === 'object' ? dish?.name || '' : dish || ''
    const targetOf = (dish) => typeof dish === 'object' && dish ? dish : { name: nameOf(dish) }
    const has = (list, dish) => list.some((item) =>
        (dish?.id && item.id === dish.id) || item.name === nameOf(dish))
    const add = (list, dish) => {
        const item = normalizeDish(dish)
        return item ? [item, ...list.filter((d) => d.id !== item.id && d.name !== item.name)] : list
    }
    const remove = (list, dish) => list.filter((item) =>
        dish.id ? item.id !== dish.id : item.name !== nameOf(dish))
    // 把接口错误统一转成页面可以直接判断的结果
    const fail = (err) => ({
        ok: false,
        message: err?.message || '操作失败，请稍后重试',
        needLogin: err?.status === 401
    })

    // 加载当前用户的点赞、收藏和浏览记录
    // 没有登录时清空列表；token 没变化且不是强制刷新时直接跳过
    async function load(force = false) {
        if (loading) return
        if (!user.token) {
            likes.value = []
            favorites.value = []
            history.value = []
            loadedForToken = '__guest__'
            return
        }
        if (!force && loadedForToken === user.token) return
        loading = true
        try {
            const res = await actionApi.mine()
            likes.value = (res?.likes || []).map(normalizeDish).filter(Boolean)
            favorites.value = (res?.favorites || []).map(normalizeDish).filter(Boolean)
            history.value = (res?.history || [])
                .filter((item) => item?.dish)
                .map((item) => ({
                    name: item.dish.name,
                    time: Date.parse(item.viewedAt) || Date.now(),
                    dish: normalizeDish(item.dish)
                }))
                .slice(0, HISTORY_LIMIT)
            loadedForToken = user.token
        } catch (err) {
            if (err?.status === 401) {
                likes.value = []
                favorites.value = []
                history.value = []
            }
        } finally {
            loading = false
        }
    }

    // 判断某个菜品是否已点赞、是否已收藏
    const isLiked = (dish) => has(likes.value, dish)
    const isFavorite = (dish) => has(favorites.value, dish)

    // 点赞和收藏的接口结构相同，共用一套切换逻辑
    async function toggle(kind, dish) {
        if (!user.token) return { ok: false, needLogin: true, message: '请先登录' }
        const target = targetOf(dish)
        if (!target.id) {
            return { ok: false, message: `菜品信息不完整，无法${kind === 'like' ? '点赞' : '收藏'}` }
        }
        try {
            const res = kind === 'like'
                ? await actionApi.like(target.id)
                : await actionApi.favorite(target.id)
            const on = Boolean(kind === 'like' ? res?.liked : res?.favorited)
            const list = kind === 'like' ? likes : favorites
            list.value = on ? add(list.value, target) : remove(list.value, target)
            return { ok: true, [kind === 'like' ? 'liked' : 'favorited']: on }
        } catch (err) {
            return fail(err)
        }
    }

    // 点赞或收藏成功后，立即更新本地列表，页面不用重新请求
    const toggleLike = (dish) => toggle('like', dish)
    const toggleFavorite = (dish) => toggle('favorite', dish)

    // 浏览记录由后端保存，这里同步本地列表
    // 浏览记录由后端保存，这里同步本地列表；recorded 为 false 表示不记录
    async function addHistory(dish) {
        if (!dish?.id || !user.token) return
        try {
            const res = await actionApi.history(dish.id)
            if (res && res.recorded === false) return
            const item = normalizeDish(dish)
            history.value = [
                { name: item.name, time: Date.now(), dish: item },
                ...history.value.filter((h) => h.dish?.id !== item.id && h.name !== item.name)
            ].slice(0, HISTORY_LIMIT)
        } catch {}
    }

    // 清空浏览记录
    async function clearHistory() {
        if (!user.token) {
            history.value = []
            return { ok: true }
        }
        try {
            await actionApi.clearHistory()
            history.value = []
            return { ok: true }
        } catch (err) {
            return fail(err)
        }
    }

    // 用户登录或退出后，自动重新加载互动数据
    watch(() => user.token, () => load(true), { immediate: true })

    return {
        likes,
        favorites,
        history,
        load,
        isLiked,
        isFavorite,
        toggleLike,
        toggleFavorite,
        addHistory,
        clearHistory
    }
})
