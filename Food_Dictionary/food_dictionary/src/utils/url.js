/* 后端地址与静态资源地址处理 */
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '')

/* 后端返回的图片一般是 /uploads/xxx 相对路径，浏览器需要带上后端域名才能显示 */
export function assetUrl(value) {
    if (!value) return ''
    const text = String(value)
    if (text.startsWith('data:image/')) return text
    if (text.startsWith('http://') || text.startsWith('https://')) return text
    return `${API_BASE}/${text.replace(/^\/+/, '')}`
}

/* 把带后端域名的地址还原成 /uploads/xxx，保存到数据库时统一存相对路径 */
export function relativeUploadUrl(value) {
    if (!value) return ''
    const text = String(value)
    if (text.startsWith(`${API_BASE}/`)) return text.slice(API_BASE.length)
    return text
}
