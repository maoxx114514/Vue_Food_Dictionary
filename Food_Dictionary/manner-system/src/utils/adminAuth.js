/* 后台登录态：token 与当前管理员信息放在 localStorage，随请求发送 Bearer token */
const TOKEN_KEY = 'token'
const ADMIN_KEY = 'admin'

export function getToken() {
    return localStorage.getItem(TOKEN_KEY) || ''
}

export function setLogin(token, admin) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(ADMIN_KEY, JSON.stringify(admin || null))
}

export function getCurrentAdmin() {
    try {
        return JSON.parse(localStorage.getItem(ADMIN_KEY) || 'null')
    } catch {
        return null
    }
}

export function setCurrentAdmin(admin) {
    localStorage.setItem(ADMIN_KEY, JSON.stringify(admin || null))
}

export function clearLogin() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ADMIN_KEY)
}

export function isSuperAdmin() {
    return getCurrentAdmin()?.role === 'super_admin'
}

export function canWrite() {
    const role = getCurrentAdmin()?.role
    return role === 'super_admin' || role === 'editor'
}
