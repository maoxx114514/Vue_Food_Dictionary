// 全部餐食页的筛选状态：口味单选、场景多选、关键词搜索
import { reactive, computed } from 'vue'
import { defineStore } from 'pinia'
import { useDishStore } from './dish.js'

const emptyFilters = () => ({
    keyword: '',
    flavor: '全部',
    scenes: []
})

export const useFilterStore = defineStore('filter', () => {
    // 筛选依赖菜品列表，所以先拿到菜品 store
    const dish = useDishStore()
    // 当前筛选条件
    const filters = reactive(emptyFilters())

    // 切换场景多选
    function toggleScene(scene) {
        const index = filters.scenes.indexOf(scene)
        if (index > -1) filters.scenes.splice(index, 1)
        else filters.scenes.push(scene)
    }

    // 根据当前条件过滤菜品，返回给页面显示
    const filteredDishes = computed(() => {
        const keyword = filters.keyword.trim().toLowerCase()
        return dish.dishes.filter((item) => {
            if (filters.flavor !== '全部' && item.flavor !== filters.flavor) return false
            if (filters.scenes.length && !(item.scenes || []).some((s) => filters.scenes.includes(s))) return false
            if (!keyword) return true
            const materials = (item.materials || []).map((m) =>
                typeof m === 'string' ? m : m.text || `${m.name || ''} ${m.amount || ''}`)
            return [item.name, item.flavor, ...(item.scenes || []), ...materials]
                .join(' ').toLowerCase().includes(keyword)
        })
    })

    // 任意条件生效时，页面显示已选筛选标签
    const hasFilter = computed(() =>
        filters.flavor !== '全部' || filters.scenes.length > 0 || filters.keyword.trim() !== '')

    // 一键恢复默认筛选条件
    function resetAll() {
        Object.assign(filters, emptyFilters())
    }

    return { filters, filteredDishes, hasFilter, toggleScene, resetAll }
})
