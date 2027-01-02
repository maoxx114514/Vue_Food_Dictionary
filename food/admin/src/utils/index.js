// 后台通用工具：接口地址、图标和菜品数据处理、登录信息存储
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

// 食谱审核状态对应的中文文字；状态值由后端返回
const RECIPE_STATUS_TEXT = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回'
}

// 审核状态对应的 Element Plus 标签颜色
const RECIPE_STATUS_TAG_TYPE = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger'
}

// 把状态值换成中文；不认识的状态统一按“待审核”显示
export function recipeStatusText(status) {
    return RECIPE_STATUS_TEXT[status] || '待审核'
}

// 把状态值换成标签颜色；不认识的状态使用灰色
export function recipeStatusTag(status) {
    return RECIPE_STATUS_TAG_TYPE[status] || 'info'
}

// 菜品图标的可选列表
export const ICON_OPTIONS = [
    '/icons/1f373.svg',
    '/icons/1f372.svg',
    '/icons/1f35c.svg',
    '/icons/1f957.svg',
    '/icons/1f35b.svg',
    '/icons/1f958.svg',
    '/icons/1f357.svg',
    '/icons/1f41f.svg',
    '/icons/1f966.svg',
    '/icons/1f370.svg',
    '/icons/1f963.svg',
    '/icons/1f35d.svg'
]

// 把相对图片路径补成可访问地址
export function assetUrl(value) {
    if (!value) return ''
    const text = String(value)
    if (/^(https?:|data:|\/)/.test(text)) return text
    return `${API_BASE}/${text.replace(/^\/+/, '')}`
}

// 整理菜品数据，没有图片时用图标兜底
export function normalizeDish(dish) {
    if (!dish) return null
    const icon = dish.icon || '/icons/1f37d.svg'
    const imagePath = dish.imageUrl ? assetUrl(dish.imageUrl) : ''
    return {
        ...dish,
        icon,
        imagePath,
        imageUrl: imagePath || assetUrl(icon),
        time: dish.time || `约${dish.minutes || 0}分钟`,
        scenes: Array.isArray(dish.scenes) ? dish.scenes : [],
        materials: Array.isArray(dish.materials) ? dish.materials : [],
        steps: Array.isArray(dish.steps) ? dish.steps : [],
        tips: Array.isArray(dish.tips) ? dish.tips : []
    }
}

// 把菜品表单整理成后端需要的数据
export function dishPayload(form) {
    const materials = (form.materials || [])
        .map((item) => typeof item === 'object'
            ? { name: String(item.name || '').trim(), amount: String(item.amount || '').trim() }
            : { name: String(item).trim(), amount: '' })
        .filter((item) => item.name)
    const cleanList = (list) => (list || [])
        .map((item) => typeof item === 'object'
            ? String(item.text ?? item.name ?? item.content ?? '').trim()
            : String(item).trim())
        .filter(Boolean)
    return {
        name: String(form.name || '').trim(),
        icon: form.icon || '/icons/1f373.svg',
        imageUrl: String(form.imageUrl || '').trim(),
        kcal: Number(form.kcal) || 0,
        minutes: Number(form.minutes) || 1,
        flavor: form.flavor,
        scenes: form.scenes || [],
        materials,
        steps: cleanList(form.steps),
        tips: cleanList(form.tips),
        isOnShelf: !!form.status
    }
}

const TOKEN_KEY = 'token'
const ADMIN_KEY = 'admin'

// 登录成功后保存 token 和管理员信息
export function setLogin(token, admin) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(ADMIN_KEY, JSON.stringify(admin || null))
}

// 读取本地缓存的管理员信息
export function getCurrentAdmin() {
    try {
        return JSON.parse(localStorage.getItem(ADMIN_KEY) || 'null')
    } catch {
        return null
    }
}

// 更新本地缓存的管理员信息
export function setCurrentAdmin(admin) {
    localStorage.setItem(ADMIN_KEY, JSON.stringify(admin || null))
}

// 退出登录时清除本地信息
export function clearLogin() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ADMIN_KEY)
}
