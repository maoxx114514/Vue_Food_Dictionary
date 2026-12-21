/* 后端地址与静态资源地址处理
   - 默认留空：请求走相对路径 /api、/uploads，由 Vite 代理（开发）或 Nginx 反向代理（部署）转发到后端，
     不写死 localhost/IP，局域网用 IP 访问也是同源请求。
   - 前后端分别部署在不同域名时，用环境变量 VITE_API_BASE_URL 指定完整后端地址。 */
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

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
