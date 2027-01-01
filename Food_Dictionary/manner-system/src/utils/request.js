// [文件说明] 后台 Axios 实例：Token 注入、错误提示和 401 跳登录
import axios from 'axios'
import { API_BASE } from './index.js'

// 创建 Axios 实例
const request = axios.create({
    baseURL: API_BASE,
    timeout: 15000
})

request.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) {
        config.headers.Authorization = /^Bearer\s+/i.test(token) ? token : `Bearer ${token}`
    }
    return config
})

request.interceptors.response.use(
    (response) => {
        const res = response.data
        if (res && typeof res === 'object' && 'code' in res) {
            if (res.code === 0) return res.data
            return Promise.reject(new Error(res.message || '请求失败'))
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
        if (error?.response?.status === 401) {
            localStorage.removeItem('token')
            localStorage.removeItem('admin')
            if (!window.location.hash.startsWith('#/login')) {
                window.location.hash = '#/login'
            }
        }
        const err = new Error(message)
        err.status = error?.response?.status
        return Promise.reject(err)
    }
)

export default request
