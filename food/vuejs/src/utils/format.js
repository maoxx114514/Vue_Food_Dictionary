// [文件说明] 前台通用工具：图片地址、菜品/食谱/字典数据格式化
// 接口基础地址
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

// 默认头像地址
export const DEFAULT_AVATAR = '/icons/1f464.svg'
// 可选头像列表
export const AVATAR_OPTIONS = ['/icons/1f464.svg', '/icons/1f9d1-200d-1f373.svg', '/icons/1f60b.svg', '/icons/1f35c.svg', '/icons/1f371.svg', '/icons/1f345.svg', '/icons/1f957.svg', '/icons/1f35d.svg', '/icons/1f365.svg']
// 默认菜品图标地址
export const DEFAULT_DISH_ICON = '/icons/1f37d.svg'
// 可选菜品图标
export const DISH_ICON_OPTIONS = ['/icons/1f373.svg', '/icons/1f372.svg', '/icons/1f35c.svg', '/icons/1f957.svg', '/icons/1f35b.svg', '/icons/1f958.svg', '/icons/1f357.svg', '/icons/1f41f.svg', '/icons/1f966.svg', '/icons/1f370.svg', '/icons/1f963.svg', '/icons/1f35d.svg']

// 把相对资源路径拼成可访问地址
export function assetUrl(value) {
    if (!value) return ''
    const text = String(value)
    if (/^(https?:|data:|\/)/.test(text)) return text
    return `${API_BASE}/${text.replace(/^\/+/, '')}`
}

// 把接口菜品整理成卡片/详情可用的格式
export function normalizeDish(dish) {
    if (!dish) return null
    const icon = dish.icon || DEFAULT_DISH_ICON
    const imageUrl = dish.imageUrl ? assetUrl(dish.imageUrl) : ''
    return {
        ...dish, icon,
        time: dish.time || `约${dish.minutes || 0}分钟`,
        imageUrl: imageUrl || assetUrl(icon),
        scenes: Array.isArray(dish.scenes) ? dish.scenes : [],
        materials: Array.isArray(dish.materials) ? dish.materials : [],
        steps: Array.isArray(dish.steps) ? dish.steps : [],
        tips: Array.isArray(dish.tips) ? dish.tips : []
    }
}

// 把接口食谱整理成页面可用格式
export function normalizeSubmission(item) {
    if (!item) return null
    const icon = item.icon || DEFAULT_DISH_ICON
    const minutes = Number(item.minutes) || 0
    // 后台投稿表里的食材是 { name, amount } 对象，转成和菜品一样的文本数组显示
    const rawMaterials = item.materialItems?.length ? item.materialItems : item.materials
    const materialItems = (Array.isArray(rawMaterials) ? rawMaterials : [])
        .map((m) => typeof m === 'string'
            ? { name: m, amount: '' }
            : { name: String(m?.name ?? ''), amount: String(m?.amount ?? '') })
        .filter((m) => m.name || m.amount)
    // imagePath 保存用户上传的原图，未上传时 imageUrl 回退到图标
    const imagePath = item.imageUrl ? assetUrl(item.imageUrl) : ''
    return {
        ...item, icon, imagePath,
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

// 整理字典项字段
export function normalizeDictionaryItem(dim, item) {
    if (!item) return null
    return { ...item, sort: Number(item.sort) || 0, desc: item.description || item.desc || '' }
}
