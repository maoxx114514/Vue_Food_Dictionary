// 用户相关接口：注册、登录、个人资料、密保和密码
import request from './request.js'

// 页面和 store 只需要调用这里的方法，不需要自己拼请求地址
export const userApi = {
    register: (data) => request.post('/api/auth/register', data),
    login: (data) => request.post('/api/auth/login', data),
    me: () => request.get('/api/auth/me'),
    updateProfile: (data) => request.put('/api/auth/profile', data),
    changeUsername: (data) => request.put('/api/auth/username', data),
    changePassword: (data) => request.put('/api/auth/password', data),
    question: (username) => request.get('/api/auth/password-question', { params: { username } }),
    resetPassword: (data) => request.post('/api/auth/reset-password', data)
}
