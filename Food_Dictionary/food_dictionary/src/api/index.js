// [文件说明] 前台接口封装：登录、菜品、互动、图片上传和我的食谱
import request from '../utils/request.js'

// 登录注册相关接口
export const authApi = {
    register: (data) => request.post('/api/auth/register', data),
    login: (data) => request.post('/api/auth/login', data),
    me: () => request.get('/api/auth/me'),
    updateProfile: (data) => request.put('/api/auth/profile', data),
    changeUsername: (data) => request.put('/api/auth/username', data),
    changePassword: (data) => request.put('/api/auth/password', data),
    passwordQuestion: (username) => request.get('/api/auth/password-question', { params: { username } }),
    resetPassword: (data) => request.post('/api/auth/reset-password', data)
}

// 字典读取接口
export const dictionaryApi = {
    list: () => request.get('/api/dictionaries')
}

// 菜品列表查询接口
export const getDishes = (params = {}) => request.get('/api/dishes', { params })
// 按编号查询单个菜品
export const getDishById = (id) => request.get(`/api/dishes/${id}`)

// 点赞、收藏与浏览记录接口
export const interactionApi = {
    mine: () => request.get('/api/interactions/me'),
    toggleLike: (dishId) => request.post(`/api/interactions/likes/${dishId}/toggle`),
    toggleFavorite: (dishId) => request.post(`/api/interactions/favorites/${dishId}/toggle`),
    recordHistory: (dishId) => request.post('/api/interactions/history', { dishId }),
    clearHistory: () => request.delete('/api/interactions/history')
}

// 上传原图（multipart/form-data，不压缩）
// 图片上传接口
export const uploadApi = {
    image: (file) => {
        const formData = new FormData()
        formData.append('file', file)
        return request.post('/api/upload/image', formData)
    }
}

// 我的食谱接口
export const recipeApi = {
    mine: () => request.get('/api/recipes/mine'),
    detail: (id) => request.get(`/api/recipes/mine/${id}`),
    create: (data) => request.post('/api/recipes', data),
    update: (id, data) => request.put(`/api/recipes/${id}`, data),
    remove: (id) => request.delete(`/api/recipes/${id}`)
}

