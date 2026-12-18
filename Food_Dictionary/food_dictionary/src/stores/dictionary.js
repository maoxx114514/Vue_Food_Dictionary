import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { dictionaryApi } from '../api/dictionary.js'
import { normalizeDictionaryItem } from '../utils/normalize.js'
import { useUserStore } from './user.js'
import {
    DICTIONARY_DIMENSIONS,
    LEGACY_TYPE_SLOT,
    isSeafoodName
} from '../data/dictionary.js'

/* ===================================================================
   动态字典（Pinia + 后端 /api/dictionaries）
   - 已审核通过（approved）的选项来自 GET /api/dictionaries
   - 登录用户额外拉取自己提交的待审核选项（pending）
   - 用户自定义新增走 POST /api/dictionaries/custom，后端校验并入库为 pending
   - 后台审核通过后，前台刷新/重新加载即可在筛选、推荐、上传表单中使用
   - 不再使用 localStorage 缓存字典（数据库已接手）
   =================================================================== */
const DIMS = DICTIONARY_DIMENSIONS.map((d) => d.key)

function emptyDictionary() {
    const map = {}
    for (const dim of DIMS) map[dim] = []
    return map
}

export const useDictionaryStore = defineStore('dictionary', () => {
    const user = useUserStore()
    const dictionary = ref(emptyDictionary())
    const loading = ref(false)
    const loaded = ref(false)
    const error = ref('')
    let loadedForToken = null

    function items(dim) {
        return dictionary.value[dim] || []
    }

    /* 把接口返回的分组对象（{categories:[],flavors:[]...}）归一化合并进字典 */
    function mergeGrouped(grouped, fallbackStatus) {
        if (!grouped || typeof grouped !== 'object') return
        for (const dim of DIMS) {
            const list = grouped[dim]
            if (!Array.isArray(list)) continue
            const normalized = list.map((item) => normalizeDictionaryItem(dim, item, item.status || fallbackStatus))
            /* 同一维度里 approved 优先，避免待审核条目覆盖已通过条目 */
            const exists = new Set(dictionary.value[dim].map((it) => it.name))
            for (const item of normalized) {
                if (!exists.has(item.name)) {
                    dictionary.value[dim].push(item)
                    exists.add(item.name)
                }
            }
        }
        /* 排序：按 sort 升序，保持种子顺序 */
        for (const dim of DIMS) {
            dictionary.value[dim].sort((a, b) => (a.sort || 0) - (b.sort || 0))
        }
    }

    async function load(force = false) {
        if (loading.value) return
        const key = user.token || '__guest__'
        if (!force && loaded.value && loadedForToken === key) return
        loading.value = true
        error.value = ''
        try {
            dictionary.value = emptyDictionary()
            const approved = await dictionaryApi.list()
            mergeGrouped(approved, 'approved')
            /* 已登录用户：再拉取自己提交的待审核选项 */
            if (user.token) {
                try {
                    const pending = await dictionaryApi.pending()
                    mergeGrouped(pending, 'pending')
                } catch {
                    /* 待审核列表拉取失败不影响主流程 */
                }
            }
            loaded.value = true
            loadedForToken = key
        } catch (err) {
            error.value = err?.message || '字典加载失败'
        } finally {
            loading.value = false
        }
    }

    const categoryNames = computed(() => namesFor('categories'))
    const flavorNames = computed(() => namesFor('flavors'))
    const dishTypeNames = computed(() => namesFor('dishTypes'))
    const ingredientNames = computed(() => namesFor('ingredients'))
    const sceneNames = computed(() => namesFor('scenes'))

    /* namesFor(dim, { includePending })：默认只返回已审核通过；includePending 时附带待审核 */
    function namesFor(dim, options = {}) {
        const includePending = Boolean(options.includePending)
        const list = items(dim).filter((it) => {
            if (it.status === 'approved') return true
            if (includePending && it.status === 'pending') return true
            return false
        })
        return Array.from(new Set(list.map((it) => it.name)))
    }

    function isPending(dim, name) {
        return items(dim).some((it) => it.name === name && it.status === 'pending')
    }

    function isApproved(dim, name) {
        return items(dim).some((it) => it.name === name && it.status === 'approved')
    }

    /* 用户自定义新增：后端入库 pending，成功后立即加入本地待审核列表 */
    async function addPending(dim, rawName, extra = {}) {
        const name = String(rawName || '').trim()
        if (!name) return { ok: false, message: '请输入选项名称' }
        const existing = items(dim).find((it) => it.name === name)
        if (existing) {
            if (existing.status === 'approved') {
                return { ok: false, item: existing, message: `「${name}」已经存在` }
            }
            if (existing.status === 'pending') {
                return { ok: false, item: existing, message: `「${name}」已提交，等待管理员审核` }
            }
        }
        const payload = {
            dimension: dim,
            name,
            description: String(extra.desc || '').trim()
        }
        if (dim === 'dishTypes') payload.slot = extra.slot || 'other'
        try {
            const item = await dictionaryApi.addCustom(payload)
            const normalized = normalizeDictionaryItem(dim, { ...item, status: 'pending' }, 'pending')
            const exists = items(dim).some((it) => it.name === normalized.name)
            if (!exists) {
                dictionary.value[dim].push(normalized)
                dictionary.value[dim].sort((a, b) => (a.sort || 0) - (b.sort || 0))
            }
            return {
                ok: true,
                item: normalized,
                message: `已添加「${name}」，需要等待管理员审核通过后才能使用`
            }
        } catch (err) {
            return { ok: false, message: err?.message || '添加失败' }
        }
    }

    /* 菜品类型 → 推荐角色（slot） */
    function slotOfType(name) {
        const item = items('dishTypes').find((it) => it.name === name)
        return item?.slot || LEGACY_TYPE_SLOT[name] || 'other'
    }

    function isSeafoodIngredient(name) {
        const item = items('ingredients').find((it) => it.name === name)
        if (item) return Boolean(item.seafood)
        return isSeafoodName(name)
    }

    /* 一道菜是否算海鲜：主要食材标记为海鲜，或食材/名称里含海鲜关键词 */
    function isSeafoodDish(dish) {
        if (!dish) return false
        const main = Array.isArray(dish.ingredients) ? dish.ingredients : []
        if (main.some((name) => isSeafoodIngredient(name))) return true
        const materials = Array.isArray(dish.materials) ? dish.materials : []
        const materialText = materials
            .map((m) => (typeof m === 'string' ? m : `${m?.name || ''} ${m?.amount || ''}`))
            .join(' ')
        return isSeafoodName(`${materialText} ${dish.name || ''}`)
    }

    /* 登录/退出/切换账号后自动刷新 */
    watch(
        () => user.token,
        () => {
            load(true)
        }
    )

    return {
        dictionary,
        loading,
        loaded,
        error,
        items,
        categoryNames,
        flavorNames,
        dishTypeNames,
        ingredientNames,
        sceneNames,
        namesFor,
        isPending,
        isApproved,
        addPending,
        slotOfType,
        isSeafoodIngredient,
        isSeafoodDish,
        load
    }
})
