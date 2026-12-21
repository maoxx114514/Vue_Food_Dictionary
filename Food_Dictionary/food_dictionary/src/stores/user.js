import { reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '../api/auth.js'
import { displayAvatar } from '../utils/normalize.js'
import { relativeUploadUrl } from '../utils/url.js'
import { isImageAvatar } from '../utils/avatar.js'

export const ACCOUNTS_KEY = 'fd_accounts'

/* ===================================================================
   登录 / 注册 / 个人资料（Pinia + 后端 /api/auth/*）
   - token 保存在 localStorage('token')，请求拦截器会以 Bearer 方式携带
   - 用户信息缓存在 localStorage('fd_user')，刷新时用 /api/auth/me 校验
   - 组件里继续使用 user.profile.nickname / user.profile.avatar / user.token
   - 所有方法保持与旧接口相近的返回形状：{ ok, message } / true / false
   =================================================================== */
function emptyProfile() {
    return {
        id: null,
        username: '',
        nickname: '',
        avatar: '',
        avatarType: 1,
        avatarValue: '',
        question: '',
        role: '',
        status: 1,
        createdAt: ''
    }
}

function cacheUser(raw) {
    if (!raw) return
    try {
        localStorage.setItem('fd_user', JSON.stringify(raw))
    } catch {
        /* ignore */
    }
}

function readCachedUser() {
    try {
        return JSON.parse(localStorage.getItem('fd_user') || 'null')
    } catch {
        return null
    }
}

export const useUserStore = defineStore('user', () => {
    const token = ref(localStorage.getItem('token') || '')
    const profile = reactive(emptyProfile())
    const restored = ref(false)
    const lastError = ref('')

    function applyUser(raw) {
        const data = raw || {}
        profile.id = data.id ?? null
        profile.username = data.username || ''
        profile.nickname = data.nickname || data.username || ''
        profile.avatar = displayAvatar(data)
        profile.avatarType = data.avatarType ?? 1
        profile.avatarValue = data.avatarValue ?? ''
        profile.question = data.securityQuestion || ''
        profile.role = data.role || ''
        profile.status = data.status ?? 1
        profile.createdAt = data.createdAt || ''
        if (raw) cacheUser(raw)
    }

    function setToken(value) {
        token.value = value || ''
        if (token.value) localStorage.setItem('token', token.value)
        else localStorage.removeItem('token')
    }

    function clearLocal() {
        setToken('')
        localStorage.removeItem('fd_user')
        Object.assign(profile, emptyProfile())
    }

    /* 刷新页面后：用本地 token 向后端确认身份 */
    async function restoreSession() {
        if (!token.value) {
            restored.value = true
            return false
        }
        const cached = readCachedUser()
        if (cached) applyUser(cached)
        try {
            const res = await authApi.me()
            if (res?.user) applyUser(res.user)
            else if (res?.id) applyUser(res)
            restored.value = true
            return true
        } catch (err) {
            if (err?.status === 401) clearLocal()
            restored.value = true
            return false
        }
    }

    async function login(username, password) {
        lastError.value = ''
        try {
            const res = await authApi.login({ username, password })
            setToken(res.token)
            applyUser(res.user)
            return true
        } catch (err) {
            lastError.value = err?.message || '账号或密码不正确'
            return false
        }
    }

    async function register({ username, nickname, password, confirmPassword, question, answer }) {
        try {
            // 注册时用户分别填写登录账号（username）和昵称（nickname）
            const res = await authApi.register({
                username,
                nickname,
                password,
                confirmPassword: confirmPassword || password,
                securityQuestion: question,
                securityAnswer: answer
            })
            return {
                ok: true,
                username: res?.user?.username || username,
                nickname: res?.user?.nickname || nickname
            }
        } catch (err) {
            return { ok: false, message: err?.message || '注册失败，请稍后再试' }
        }
    }

    async function getSecurityQuestion(username) {
        try {
            const res = await authApi.passwordQuestion(username)
            return {
                ok: true,
                username: res?.username || username,
                question: res?.securityQuestion || res?.question || ''
            }
        } catch (err) {
            return { ok: false, message: err?.message || '查询失败' }
        }
    }

    async function resetPasswordBySecurity(usernameOrPayload, answer, newPassword, confirmPassword) {
        try {
            let payload
            if (usernameOrPayload && typeof usernameOrPayload === 'object') {
                payload = usernameOrPayload
            } else {
                payload = { username: usernameOrPayload, answer, newPassword, confirmPassword }
            }
            await authApi.resetPassword({
                username: payload.username,
                securityAnswer: payload.answer,
                newPassword: payload.newPassword,
                confirmPassword: payload.confirmPassword || payload.newPassword
            })
            return { ok: true }
        } catch (err) {
            return { ok: false, message: err?.message || '重置失败，请检查答案' }
        }
    }

    /* 修改昵称 / 头像：{ nickname?, avatar? } */
    async function updateProfile(payload = {}) {
        const body = {}
        if (payload.nickname !== undefined) body.nickname = String(payload.nickname).trim()
        if (payload.avatar !== undefined) {
            const avatar = String(payload.avatar || '')
            if (isImageAvatar(avatar)) {
                body.avatarType = 2
                body.avatarValue = relativeUploadUrl(avatar)
            } else {
                body.avatarType = 1
                body.avatarValue = avatar
            }
        }
        try {
            const res = await authApi.updateProfile(body)
            if (res?.user) applyUser(res.user)
            return { ok: true }
        } catch (err) {
            return { ok: false, message: err?.message || '保存失败' }
        }
    }

    async function renameUsername(newUsername, password) {
        try {
            const res = await authApi.changeUsername({ newUsername, password })
            if (res?.user) applyUser(res.user)
            return { ok: true, username: res?.user?.username || newUsername }
        } catch (err) {
            return { ok: false, message: err?.message || '修改用户名失败' }
        }
    }

    async function changePassword(oldPassword, newPassword, confirmPassword) {
        try {
            await authApi.changePassword({
                oldPassword,
                newPassword,
                confirmPassword: confirmPassword || newPassword
            })
            return { ok: true }
        } catch (err) {
            return { ok: false, message: err?.message || '修改密码失败' }
        }
    }

    function logout() {
        clearLocal()
    }

    return {
        token,
        profile,
        restored,
        lastError,
        login,
        register,
        logout,
        restoreSession,
        getSecurityQuestion,
        resetPasswordBySecurity,
        updateProfile,
        renameUsername,
        changePassword
    }
})
