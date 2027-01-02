// [文件说明] 用户登录状态与个人信息 Pinia 状态
import { reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '../api/index.js'
import { DEFAULT_AVATAR } from '../utils/index.js'

// 创建空白的用户资料
function emptyProfile() {
    return {
        id: null,
        username: '',
        nickname: '',
        avatar: '',
                question: '',
        status: 1,
        createdAt: ''
    }
}

// 缓存用户资料
function cacheUser(raw) {
    if (!raw) return
    try {
        localStorage.setItem('fd_user', JSON.stringify(raw))
    } catch {

    }
}

// 读取本地缓存的用户资料
function readCachedUser() {
    try {
        return JSON.parse(localStorage.getItem('fd_user') || 'null')
    } catch {
        return null
    }
}

export const useUserStore = defineStore('user', () => {
    // 登录令牌
    const token = ref(localStorage.getItem('token') || '')
    // 当前用户资料
    const profile = reactive(emptyProfile())
    // 是否已完成登录恢复
    const restored = ref(false)
    // 登录失败提示
    const lastError = ref('')

    // 把用户信息写入状态和本地缓存
    function applyUser(raw) {
        const data = raw || {}
        profile.id = data.id ?? null
        profile.username = data.username || ''
        profile.nickname = data.nickname || data.username || ''
        profile.avatar = data.avatar || DEFAULT_AVATAR
                profile.question = data.securityQuestion || ''
        profile.status = data.status ?? 1
        profile.createdAt = data.createdAt || ''
        if (raw) cacheUser(raw)
    }

    // 保存或清除登录令牌
    function setToken(value) {
        token.value = value || ''
        if (token.value) localStorage.setItem('token', token.value)
        else localStorage.removeItem('token')
    }

    // 清理本地登录信息
    function clearLocal() {
        setToken('')
        localStorage.removeItem('fd_user')
        Object.assign(profile, emptyProfile())
    }

    // 启动时用本地 token 恢复登录状态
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

    // 核对账号密码并签发 token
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

    // 注册新用户（含密保）
    async function register({ username, nickname, password, confirmPassword, question, answer }) {
        try {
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

    // 根据账号查询密保问题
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

    // 通过密保答案重置密码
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

    // 修改昵称和头像
    async function updateProfile(payload = {}) {
        const body = {}
        if (payload.nickname !== undefined) body.nickname = String(payload.nickname).trim()
        if (payload.avatar !== undefined) body.avatar = String(payload.avatar || '')
        try {
            const res = await authApi.updateProfile(body)
            if (res?.user) applyUser(res.user)
            return { ok: true }
        } catch (err) {
            return { ok: false, message: err?.message || '保存失败' }
        }
    }

    // 修改登录用户名
    async function renameUsername(newUsername, password) {
        try {
            const res = await authApi.changeUsername({ newUsername, password })
            if (res?.user) applyUser(res.user)
            return { ok: true, username: res?.user?.username || newUsername }
        } catch (err) {
            return { ok: false, message: err?.message || '修改用户名失败' }
        }
    }

    // 修改登录密码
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

    // 退出登录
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
