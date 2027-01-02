// Axios 实例：统一带上 token、取出接口数据，并在 401 时回到登录页
import axios from 'axios'
import { API_BASE, clearLogin } from './index.js'

const request = axios.create({
    baseURL: API_BASE,
    timeout: 15000
})

// 请求前自动带上本地 token
request.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = /^Bearer\s+/i.test(token) ? token : `Bearer ${token}`
    return config
})

// 统一处理返回结果和错误
request.interceptors.response.use(
    (response) => {
        const res = response.data
        if (res && typeof res === 'object' && 'code' in res) {
            return res.code === 0 ? res.data : Promise.reject(new Error(res.message || '请求失败'))
        }
        return res
    },
    (error) => {
        const data = error?.response?.data
        let message = data?.message
        if (!message) {
            if (error?.response) message = `请求失败（状态码 ${error.response.status}）`
            else if (error?.code === 'ECONNABORTED') message = '请求超时，请稍后重试'
            else message = '网络连接失败，请确认后端服务已启动（默认端口 3000）'
        }
        // 登录过期：清除本地信息并跳到登录页
        if (error?.response?.status === 401) {
            clearLogin()
            if (!window.location.hash.startsWith('#/login')) window.location.hash = '#/login'
        }
        const err = new Error(message)
        err.status = error?.response?.status
        return Promise.reject(err)
    }
)

export default request
