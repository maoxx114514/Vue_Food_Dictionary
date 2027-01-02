// 字典状态：口味和场景统一在这里加载，页面只取名称使用
import { ref } from 'vue'
import { defineStore } from 'pinia'
import { dictApi } from '../api/dict.js'
import { normalizeDict } from '../utils/format.js'

// 只维护口味和场景这两类字典
const DIMS = ['flavors', 'scenes']
const emptyDict = () => ({ flavors: [], scenes: [] })

export const useDictStore = defineStore('dict', () => {
    // 字典数据，例如 dict.flavors、dict.scenes
    const dict = ref(emptyDict())
    // 是否已经成功加载过
    const loaded = ref(false)
    let loading = false

    // 取某一类的名称列表，例如 namesFor('flavors')
    function namesFor(dim) {
        return [...new Set((dict.value[dim] || []).map((item) => item.name))]
    }

    // 加载字典；force 为 true 时强制重新请求
    async function load(force = false) {
        if (loading || (loaded.value && !force)) return
        loading = true
        try {
            // 逐类整理并按 sort 排序
            const data = await dictApi.list()
            const next = emptyDict()
            for (const dim of DIMS) {
                const list = Array.isArray(data?.[dim]) ? data[dim] : []
                next[dim] = list
                    .map(normalizeDict)
                    .filter(Boolean)
                    .sort((a, b) => (a.sort || 0) - (b.sort || 0))
            }
            dict.value = next
            loaded.value = true
        } catch {} finally {
            loading = false
        }
    }

    return { dict, loaded, namesFor, load }
})
