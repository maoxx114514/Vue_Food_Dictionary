import { assetUrl } from './url.js'

/* 把后端返回的菜品对象整理成前端组件使用的形状（图片地址转成完整 URL） */
export function normalizeDish(dish) {
    if (!dish) return null
    const image = assetUrl(dish.imageUrl || dish.image || '')
    return {
        ...dish,
        image,
        imageUrl: image,
        cats: Array.isArray(dish.cats) ? dish.cats : [],
        tags: Array.isArray(dish.tags) ? dish.tags : [],
        ingredients: Array.isArray(dish.ingredients) ? dish.ingredients : [],
        scenes: Array.isArray(dish.scenes) ? dish.scenes : [],
        materials: Array.isArray(dish.materials) ? dish.materials : [],
        steps: Array.isArray(dish.steps) ? dish.steps : [],
        tips: Array.isArray(dish.tips) ? dish.tips : []
    }
}

/* 把后端返回的食谱提交对象整理成前端卡片/编辑表单使用的形状 */
export function normalizeSubmission(item) {
    if (!item) return null
    const image = assetUrl(item.imageUrl || item.image || '')
    return {
        ...item,
        image,
        imageUrl: image,
        cats: Array.isArray(item.cats) ? item.cats : [],
        tags: Array.isArray(item.tags) ? item.tags : [],
        ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
        scenes: Array.isArray(item.scenes) ? item.scenes : [],
        materials: Array.isArray(item.materials) ? item.materials : [],
        steps: Array.isArray(item.steps) ? item.steps : [],
        tips: Array.isArray(item.tips) ? item.tips : [],
        createdAt: Date.parse(item.submittedAt) || Date.parse(item.updatedAt) || Date.now(),
        updatedAt: Date.parse(item.updatedAt) || Date.parse(item.submittedAt) || Date.now()
    }
}

/* 字典项整理（后端字段 description / isSeafood → 前端使用的 desc / seafood） */
export function normalizeDictionaryItem(dim, item, status) {
    if (!item) return null
    return {
        ...item,
        name: item.name,
        status: status || item.status || 'approved',
        sort: Number(item.sort) || 0,
        desc: item.description || item.desc || '',
        createdBy: item.createdBy || '',
        createdAt: item.createdAt || '',
        slot: item.slot || (dim === 'dishTypes' ? 'other' : null),
        seafood: Boolean(item.isSeafood ?? item.seafood ?? false)
    }
}

/* 用户对象 → 显示用头像地址 */
export function displayAvatar(user) {
    if (!user) return ''
    if (user.avatarType === 2) return assetUrl(user.avatarValue || user.avatar || '')
    return user.avatarValue || user.avatar || ''
}
