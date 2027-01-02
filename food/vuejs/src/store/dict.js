// [文件说明] 字典（口味/场景）Pinia 状态
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { dictionaryApi } from '../api/index.js'
import { normalizeDictionaryItem } from '../utils/index.js'
import { DICTIONARY_DIMENSIONS } from '../data/dictionary.js'

const DIMS = DICTIONARY_DIMENSIONS.map((d) => d.key)

// 生成空字典
function emptyDictionary() {
    const map = {}
    for (const dim of DIMS) map[dim] = []
    return map
}

export const useDictionaryStore = defineStore('dictionary', () => {
    // 口味、场景字典数据
    const dictionary = ref(emptyDictionary())
    // 加载状态
    const loading = ref(false)
    // 是否已加载完成
    const loaded = ref(false)
    // 错误信息
    const error = ref('')

    // 读取某维度的全部字典项
    function items(dim) {
        return dictionary.value[dim] || []
    }

    // 读取某维度的名称列表
    function namesFor(dim) {
        return Array.from(new Set(items(dim).map((it) => it.name)))
    }

    // 加载当前页列表数据
    async function load(force = false) {
        if (loading.value) return
        if (!force && loaded.value) return
        loading.value = true
        error.value = ''
        try {
            const grouped = await dictionaryApi.list()
            const next = emptyDictionary()
            for (const dim of DIMS) {
                const list = Array.isArray(grouped?.[dim]) ? grouped[dim] : []
                next[dim] = list
                    .map((item) => normalizeDictionaryItem(dim, item))
                    .sort((a, b) => (a.sort || 0) - (b.sort || 0))
            }
            dictionary.value = next
            loaded.value = true
        } catch (err) {
            error.value = err?.message || '字典加载失败'
        } finally {
            loading.value = false
        }
    }

    // 全部口味名称
    const flavorNames = computed(() => namesFor('flavors'))
    // 全部场景名称
    const sceneNames = computed(() => namesFor('scenes'))

    return {
        dictionary,
        loading,
        loaded,
        error,
        items,
        namesFor,
        flavorNames,
        sceneNames,
        load
    }
})
