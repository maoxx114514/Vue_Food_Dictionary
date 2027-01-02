// 菜品状态：所有页面共用一份菜品列表，避免重复请求
import { ref } from 'vue'
import { defineStore } from 'pinia'
import { dishApi } from '../api/dish.js'
import { normalizeDish } from '../utils/format.js'

export const useDishStore = defineStore('dish', () => {
    // 菜品列表、加载状态和错误信息
    const dishes = ref([])
    const loading = ref(false)
    const error = ref('')
    let loaded = false

    // 加载菜品；force 为 true 时忽略缓存重新请求
    // 正在加载或已经加载过时不重复请求
    async function load(force = false) {
        if (loading.value || (loaded && !force)) return
        loading.value = true
        error.value = ''
        try {
            const res = await dishApi.list({ page: 1, pageSize: 100 })
            const list = Array.isArray(res) ? res : res?.items || []
            dishes.value = list.map(normalizeDish).filter(Boolean)
            loaded = true
        } catch (err) {
            error.value = err?.message || '菜品加载失败，请确认后端服务已启动'
        } finally {
            loading.value = false
        }
    }

    return { dishes, loading, error, load }
})
