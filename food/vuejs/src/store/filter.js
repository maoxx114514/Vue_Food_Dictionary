// [文件说明] 全部餐食筛选 Pinia 状态
import { reactive, computed } from 'vue'
import { defineStore } from 'pinia'
import { useDishStore } from './dish.js'

// 创建空白筛选条件
const emptyFilters = () => ({
    keyword: '',
    flavor: '全部',
    scenes: []
})

export const useFilterStore = defineStore('filter', () => {
    // 菜品状态实例
    const dishStore = useDishStore()
    // 当前筛选条件
    const filters = reactive(emptyFilters())

    // 切换上架/启用状态
    function toggle(field, value) {
        const list = filters[field]
        const index = list.indexOf(value)
        if (index > -1) list.splice(index, 1)
        else list.push(value)
    }

    // 按当前筛选条件得到的菜品列表
    const filteredDishes = computed(() => {
        const kw = filters.keyword.trim().toLowerCase()
        return dishStore.dishes.filter((d) => {
            if (filters.flavor !== '全部' && d.flavor !== filters.flavor) return false
            if (filters.scenes.length && !(d.scenes || []).some((s) => filters.scenes.includes(s))) return false
            if (!kw) return true
            const materials = (d.materials || []).map((m) => (typeof m === 'string' ? m : m.text || `${m.name || ''} ${m.amount || ''}`))
            const text = [d.name, d.flavor, ...(d.scenes || []), ...materials].join(' ').toLowerCase()
            return text.includes(kw)
        })
    })

    // 判断当前是否使用了筛选条件
    const hasFilter = computed(() =>
        filters.flavor !== '全部' ||
        filters.scenes.length > 0 ||
        filters.keyword.trim() !== ''
    )

    // 重置全部筛选条件
    function resetAll() {
        Object.assign(filters, emptyFilters())
    }

    return { filters, filteredDishes, hasFilter, toggle, resetAll }
})
