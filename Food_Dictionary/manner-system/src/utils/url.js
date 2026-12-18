/* 后端地址与静态资源地址处理 */
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '')

export function assetUrl(value) {
    if (!value) return ''
    const text = String(value)
    if (text.startsWith('data:image/')) return text
    if (text.startsWith('http://') || text.startsWith('https://')) return text
    return `${API_BASE}/${text.replace(/^\/+/, '')}`
}

export function relativeUploadUrl(value) {
    if (!value) return ''
    const text = String(value)
    if (text.startsWith(`${API_BASE}/`)) return text.slice(API_BASE.length)
    return text
}
