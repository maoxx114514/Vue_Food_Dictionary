// Axios 实例：统一处理接口地址、登录 token、返回数据和错误提示
import axios from 'axios'
import { API_BASE } from '../utils/config.js'

// 所有接口都通过这个实例发送
const request = axios.create({
    baseURL: API_BASE,
    timeout: 15000
})

// 请求发出前：如果本地有 token，就放到请求头 Authorization 中
request.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = /^Bearer\s+/i.test(token) ? token : `Bearer ${token}`
    return config
})

// 响应回来后：成功就取出 data，失败就转成可以直接给用户看的错误文字
request.interceptors.response.use(
    (response) => {
        const res = response.data
        if (res && typeof res === 'object' && 'code' in res) {
            return res.code === 0 ? res.data : Promise.reject(new Error(res.message || '请求失败'))
        }
        return res
    },
    (error) => {
        // 优先使用后端返回的 message，其次区分超时、断网和普通请求失败
        const data = error.response?.data
        const message = data?.message
            || (error.response ? `请求失败（状态码 ${error.response.status}）` : '')
            || (error.code === 'ECONNABORTED' ? '请求超时，请稍后重试' : '网络连接失败，请确认后端服务已启动（默认端口 3000）')
        const err = new Error(message)
        err.status = error.response?.status
        return Promise.reject(err)
    }
)

export default request
