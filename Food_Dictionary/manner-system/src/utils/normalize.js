import { assetUrl, relativeUploadUrl } from './url.js'

/* 后端菜品对象 → 后台页面使用的形状
   - 后端 isOnShelf（布尔）→ 页面沿用 status（布尔开关）
   - 图片：数据库存相对路径，页面预览用 assetUrl */
export function normalizeDish(dish) {
    if (!dish) return null
    const image = assetUrl(dish.imageUrl || dish.image || '')
    return {
        ...dish,
        image,
        imageUrl: image,
        status: dish.status !== undefined ? Boolean(dish.status) : Boolean(dish.isOnShelf),
        cats: Array.isArray(dish.cats) ? dish.cats : [],
        tags: Array.isArray(dish.tags) ? dish.tags : [],
        ingredients: Array.isArray(dish.ingredients) ? dish.ingredients : [],
        scenes: Array.isArray(dish.scenes) ? dish.scenes : [],
        materials: Array.isArray(dish.materials) ? dish.materials : [],
        steps: Array.isArray(dish.steps) ? dish.steps : [],
        tips: Array.isArray(dish.tips) ? dish.tips : []
    }
}

/* 后端食谱提交对象 → 审核页面使用的形状 */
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
        tips: Array.isArray(item.tips) ? item.tips : []
    }
}

/* 字典项：后端 description / isSeafood → 页面沿用 desc / seafood */
export function normalizeDictionaryItem(item) {
    if (!item) return null
    return {
        ...item,
        status: item.status || 'approved',
        sort: Number(item.sort) || 0,
        desc: item.description || item.desc || '',
        slot: item.slot || 'other',
        seafood: Boolean(item.isSeafood ?? item.seafood ?? false),
        rejectReason: item.rejectReason || ''
    }
}

/* 管理员对象 */
export function normalizeAdmin(row) {
    if (!row) return null
    return {
        ...row,
        name: row.displayName || row.name || row.username || '',
        displayName: row.displayName || row.name || row.username || '',
        status: row.status !== undefined ? Boolean(row.status) : true
    }
}

/* 前台用户对象 */
export function normalizeAppUser(row) {
    if (!row) return null
    return {
        ...row,
        status: row.enabled !== undefined ? Boolean(row.enabled) : Boolean(row.status),
        uploadedCount: Number(row.uploadedCount || 0)
    }
}

/* 后台表单 → 菜品接口 payload */
export function dishPayload(form) {
    const materials = Array.isArray(form.materials)
        ? form.materials
            .map((m) => {
                if (m && typeof m === 'object') {
                    return { name: String(m.name || '').trim(), amount: String(m.amount || '').trim() }
                }
                const raw = String(m ?? '').trim()
                const match = raw.match(/^(.+?)\s+(.+)$/)
                return match ? { name: match[1].trim(), amount: match[2].trim() } : { name: raw, amount: '' }
            })
            .filter((m) => m.name)
        : []
    const cleanList = (list) =>
        (Array.isArray(list) ? list : [])
            .map((item) => {
                if (item && typeof item === 'object') return String(item.text ?? item.name ?? item.content ?? '').trim()
                return String(item ?? '').trim()
            })
            .filter(Boolean)
    return {
        name: form.name,
        cats: form.cats,
        tags: form.tags,
        badge: form.badge || '',
        kcal: Number(form.kcal) || 0,
        time: form.time || '',
        minutes: form.minutes,
        emoji: form.emoji || '🍳',
        imageUrl: relativeUploadUrl(form.image || ''),
        flavor: form.flavor,
        type: form.type,
        difficulty: form.difficulty,
        spicy: form.spicy,
        price: form.price,
        ingredients: form.ingredients,
        scenes: form.scenes,
        materials,
        steps: cleanList(form.steps),
        tips: cleanList(form.tips),
        isOnShelf: form.status
    }
}
