// [文件说明] 菜品列表 Pinia 状态
import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { getDishes } from '../api/index.js'
import { normalizeDish } from '../utils/index.js'

export const useDishStore = defineStore('dish', () => {
    // 菜品列表
    const dishes = ref([])
    // 加载状态
    const loading = ref(false)
    // 错误信息
    const error = ref('')
    // 是否已加载完成
    const loaded = ref(false)

    // 获取菜品列表（首次或强制刷新）
    async function fetchDishes(force = false) {
        if (loading.value) return
        if (loaded.value && !force) return
        loading.value = true
        error.value = ''
        try {
            const res = await getDishes({ page: 1, pageSize: 100 })
            const list = Array.isArray(res) ? res : res?.items || []
            dishes.value = list.map(normalizeDish)
            loaded.value = true
        } catch (err) {
            error.value = err?.message || '菜品加载失败，请确认后端服务已启动'
        } finally {
            loading.value = false
        }
    }

    // 按菜名索引的菜品映射
    const dishMap = computed(() => {
        const map = new Map()
        for (const dish of dishes.value) {
            map.set(dish.name, dish)
        }
        return map
    })

    // 按编号索引的菜品映射
    const dishById = computed(() => {
        const map = new Map()
        for (const dish of dishes.value) {
            map.set(dish.id, dish)
        }
        return map
    })

    return { dishes, loading, error, loaded, fetchDishes, dishMap, dishById }
})
