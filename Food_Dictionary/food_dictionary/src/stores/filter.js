import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useDishStore } from './dish.js'

/* ===================================================================
   全部餐食页的筛选条件（Pinia）
   把条件抽到 store 里：切去别的页面再回来，已选条件还在。
   匹配规则：
   - 口味 / 难度：单选（“全部”表示不限）
   - 食材：多选，必须同时包含选中的每一种（条件越多，结果越少）
   - 场景：多选，满足其中任意一个即可
   - 五个条件之间是“与”关系
   =================================================================== */
export const useFilterStore = defineStore('filter', () => {
    const dishStore = useDishStore()

    const keyword = ref('')
    const sortBy = ref('default')

    const flavor = ref('全部')
    const difficulty = ref('全部')
    const ingredients = ref([])
    const scenes = ref([])

    function toggleIngredient(item) {
        const index = ingredients.value.indexOf(item)
        if (index > -1) ingredients.value.splice(index, 1)
        else ingredients.value.push(item)
    }

    function toggleScene(item) {
        const index = scenes.value.indexOf(item)
        if (index > -1) scenes.value.splice(index, 1)
        else scenes.value.push(item)
    }

    // 菜品耗时（分钟）：优先用数据里的 minutes，没有就从 "约30分钟" 里解析
    const minutesOf = (dish) => dish.minutes ?? (parseInt(String(dish.time).replace(/\D/g, ''), 10) || 999)

    /* 根据菜品数据 + 当前条件算出结果 */
    const filteredDishes = computed(() => {
        const kw = keyword.value.trim().toLowerCase()

        const result = dishStore.dishes.filter((d) => {
            const okFlavor = flavor.value === '全部' || d.flavor === flavor.value
            const okIngredients = ingredients.value.every((item) => d.ingredients.includes(item))
            const okScenes = scenes.value.length === 0 || scenes.value.some((item) => d.scenes.includes(item))
            const okDifficulty = difficulty.value === '全部' || d.difficulty === difficulty.value
            const okKeyword = !kw
                || d.name.toLowerCase().includes(kw)
                || d.tags.some((t) => t.toLowerCase().includes(kw))
                || d.ingredients.some((i) => i.includes(kw))
            return okFlavor && okIngredients && okScenes && okDifficulty && okKeyword
        })

        if (sortBy.value === 'kcal-asc') {
            return [...result].sort((a, b) => a.kcal - b.kcal)
        }
        if (sortBy.value === 'time-asc') {
            return [...result].sort((a, b) => minutesOf(a) - minutesOf(b))
        }
        return result
    })

    const hasFilter = computed(() =>
        flavor.value !== '全部'
        || difficulty.value !== '全部'
        || ingredients.value.length > 0
        || scenes.value.length > 0
        || keyword.value.trim() !== ''
    )

    function resetAll() {
        flavor.value = '全部'
        difficulty.value = '全部'
        ingredients.value = []
        scenes.value = []
        keyword.value = ''
        sortBy.value = 'default'
    }

    return {
        keyword,
        sortBy,
        flavor,
        difficulty,
        ingredients,
        scenes,
        filteredDishes,
        hasFilter,
        toggleIngredient,
        toggleScene,
        resetAll
    }
})
