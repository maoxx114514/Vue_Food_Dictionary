import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { getDishes } from '../api/dish.js'
import { normalizeDish } from '../utils/normalize.js'

/* ===================================================================
   菜品数据（Axios → 后端 GET /api/dishes）
   - 后端返回 { items, total, page, pageSize }
   - 组件使用 dishStore.dishes / dishMap / loading / error / fetchDishes
   =================================================================== */
export const useDishStore = defineStore('dish', () => {
    const dishes = ref([])
    const loading = ref(false)
    const error = ref('')
    const loaded = ref(false)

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

    const dishMap = computed(() => {
        const map = new Map()
        for (const dish of dishes.value) {
            map.set(dish.name, dish)
        }
        return map
    })

    const dishById = computed(() => {
        const map = new Map()
        for (const dish of dishes.value) {
            map.set(dish.id, dish)
        }
        return map
    })

    return { dishes, loading, error, loaded, fetchDishes, dishMap, dishById }
})
