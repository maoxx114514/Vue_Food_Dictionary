import axios from 'axios'
import { API_BASE } from './url.js'

/* ===================================================================
   Axios 实例（统一封装）
   - baseURL：指向本地 Express 后端（默认 http://localhost:3000，可用 .env 的 VITE_API_BASE_URL 覆盖）
   - 请求拦截器：自动带上登录 token（localStorage 里存的是后端返回的原始 JWT）
   - 响应拦截器：把 { code, message, data } 统一拆包成 data，出错时给出可读的报错信息
   =================================================================== */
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
            else message = '网络连接失败，请确认后端服务已启动（默认 http://localhost:3000）'
        }
        const err = new Error(message)
        err.status = error?.response?.status
        return Promise.reject(err)
    }
)

export default request
