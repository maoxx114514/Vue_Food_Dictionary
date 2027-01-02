// 用户状态：保存 token、个人资料，以及登录、注册、密保和资料修改方法
import { reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { userApi } from '../api/user.js'
import { DEFAULT_AVATAR } from '../utils/config.js'

// 用户资料在 localStorage 中的缓存键名
const USER_KEY = 'fd_user'
// 没有登录时的空白资料
const emptyProfile = () => ({
    id: null,
    username: '',
    nickname: '',
    avatar: '',
    question: '',
    status: 1,
    createdAt: ''
})

// 读取上次缓存的用户资料，缓存损坏时返回 null
function readCache() {
    try {
        return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
    } catch {
        return null
    }
}

export const useUserStore = defineStore('user', () => {
    // 登录令牌，刷新页面后从 localStorage 恢复
    const token = ref(localStorage.getItem('token') || '')
    // 当前用户资料
    const profile = reactive(emptyProfile())
    // 最近一次登录失败的原因
    const lastError = ref('')

    // 把后端用户资料同步到 state 和本地缓存
    function saveUser(raw) {
        if (!raw) return
        Object.assign(profile, {
            id: raw.id ?? null,
            username: raw.username || '',
            nickname: raw.nickname || raw.username || '',
            avatar: raw.avatar || DEFAULT_AVATAR,
            question: raw.securityQuestion || '',
            status: raw.status ?? 1,
            createdAt: raw.createdAt || ''
        })
        try {
            localStorage.setItem(USER_KEY, JSON.stringify(raw))
        } catch {}
    }

    // 保存 token；传空值表示清除
    function setToken(value) {
        token.value = value || ''
        if (token.value) localStorage.setItem('token', token.value)
        else localStorage.removeItem('token')
    }

    // 退出登录：清掉 token、缓存和当前资料
    function clearLocal() {
        setToken('')
        localStorage.removeItem(USER_KEY)
        Object.assign(profile, emptyProfile())
    }

    // 用本地 token 恢复登录状态；遇到 401 说明 token 过期，需要重新登录
    async function restore() {
        if (!token.value) return false
        const cached = readCache()
        if (cached) saveUser(cached)
        try {
            const res = await userApi.me()
            const raw = res?.user || (res?.id ? res : null)
            if (raw) saveUser(raw)
            return true
        } catch (err) {
            if (err?.status === 401) clearLocal()
            return false
        }
    }

    // 登录成功后保存 token 和用户资料
    async function login(username, password) {
        lastError.value = ''
        try {
            const res = await userApi.login({ username, password })
            setToken(res.token)
            saveUser(res.user)
            return true
        } catch (err) {
            lastError.value = err?.message || '账号或密码不正确'
            return false
        }
    }

    // 注册新用户，页面通过 ok 判断是否成功
    async function register({ username, nickname, password, confirmPassword, question, answer }) {
        try {
            const res = await userApi.register({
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
    async function getQuestion(username) {
        try {
            const res = await userApi.question(username)
            return {
                ok: true,
                username: res?.username || username,
                question: res?.securityQuestion || res?.question || ''
            }
        } catch (err) {
            return { ok: false, message: err?.message || '查询失败' }
        }
    }

    // 回答密保问题并重置密码
    async function resetPassword({ username, answer, newPassword, confirmPassword }) {
        try {
            await userApi.resetPassword({
                username,
                securityAnswer: answer,
                newPassword,
                confirmPassword: confirmPassword || newPassword
            })
            return { ok: true }
        } catch (err) {
            return { ok: false, message: err?.message || '重置失败，请检查答案' }
        }
    }

    // 修改昵称或头像，只提交传入的字段
    async function updateProfile(payload = {}) {
        const body = {}
        if (payload.nickname !== undefined) body.nickname = String(payload.nickname).trim()
        if (payload.avatar !== undefined) body.avatar = String(payload.avatar || '')
        try {
            const res = await userApi.updateProfile(body)
            if (res?.user) saveUser(res.user)
            return { ok: true }
        } catch (err) {
            return { ok: false, message: err?.message || '保存失败' }
        }
    }

    // 修改登录用户名
    async function changeUsername(newUsername, password) {
        try {
            const res = await userApi.changeUsername({ newUsername, password })
            if (res?.user) saveUser(res.user)
            return { ok: true, username: res?.user?.username || newUsername }
        } catch (err) {
            return { ok: false, message: err?.message || '修改用户名失败' }
        }
    }

    // 修改登录密码
    async function changePassword(oldPassword, newPassword, confirmPassword) {
        try {
            await userApi.changePassword({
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
        lastError,
        login,
        register,
        logout,
        restore,
        getQuestion,
        resetPassword,
        updateProfile,
        changeUsername,
        changePassword
    }
})
