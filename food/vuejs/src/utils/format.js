// 数据整理工具：把后端返回的数据补成页面直接可用的格式
import { API_BASE, DEFAULT_DISH_ICON } from './config.js'

// 相对图片路径补上后端地址
export function assetUrl(value) {
    if (!value) return ''
    const text = String(value)
    if (/^(https?:|data:|\/)/.test(text)) return text
    return `${API_BASE}/${text.replace(/^\/+/, '')}`
}

// 整理菜品数据
// 整理菜品数据：补默认图标、显示时间和空的数组字段
export function normalizeDish(dish) {
    if (!dish) return null
    const icon = dish.icon || DEFAULT_DISH_ICON
    const imageUrl = dish.imageUrl ? assetUrl(dish.imageUrl) : ''
    return {
        ...dish,
        icon,
        time: dish.time || `约${dish.minutes || 0}分钟`,
        imageUrl: imageUrl || assetUrl(icon),
        scenes: Array.isArray(dish.scenes) ? dish.scenes : [],
        materials: Array.isArray(dish.materials) ? dish.materials : [],
        steps: Array.isArray(dish.steps) ? dish.steps : [],
        tips: Array.isArray(dish.tips) ? dish.tips : []
    }
}

// 整理我的食谱数据
// 整理食谱数据：兼容文本食材和对象食材，没有图片时回退到图标
export function normalizeRecipe(item) {
    if (!item) return null
    const icon = item.icon || DEFAULT_DISH_ICON
    const minutes = Number(item.minutes) || 0
    const raw = item.materialItems?.length ? item.materialItems : item.materials
    const materialItems = (Array.isArray(raw) ? raw : [])
        .map((m) => typeof m === 'string'
            ? { name: m, amount: '' }
            : { name: String(m?.name ?? ''), amount: String(m?.amount ?? '') })
        .filter((m) => m.name || m.amount)
    const imagePath = item.imageUrl ? assetUrl(item.imageUrl) : ''
    return {
        ...item,
        icon,
        imagePath,
        time: item.time || `约${minutes}分钟`,
        imageUrl: imagePath || assetUrl(icon),
        scenes: Array.isArray(item.scenes) ? item.scenes : [],
        materials: materialItems.map((m) => `${m.name} ${m.amount}`.trim()).filter(Boolean),
        materialItems,
        steps: Array.isArray(item.steps) ? item.steps : [],
        tips: Array.isArray(item.tips) ? item.tips : [],
        createdAt: Date.parse(item.submittedAt) || Date.parse(item.createdAt) || Date.now(),
        updatedAt: Date.parse(item.updatedAt) || Date.parse(item.submittedAt) || Date.now()
    }
}

// 整理字典项
// 整理字典项：统一 sort 和描述字段
export function normalizeDict(item) {
    if (!item) return null
    return { ...item, sort: Number(item.sort) || 0, desc: item.description || item.desc || '' }
}
