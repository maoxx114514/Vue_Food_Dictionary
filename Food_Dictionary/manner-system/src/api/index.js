import request from '../utils/request.js'

/* -------------------- 登录/管理员信息 -------------------- */
export const adminLogin = (data) => request.post('/api/admin/auth/login', data)
export const adminMe = () => request.get('/api/admin/auth/me')
export const adminLogout = () => request.post('/api/admin/auth/logout')

/* -------------------- 公开字典（后台下拉用） -------------------- */
export const getPublicDictionaries = () => request.get('/api/dictionaries')

/* -------------------- 数据概览 -------------------- */
export const getDashboard = () => request.get('/api/admin/dashboard')

/* -------------------- 菜品管理 -------------------- */
export const getAdminDishes = (params) => request.get('/api/admin/dishes', { params })
export const getAdminDish = (id) => request.get(`/api/admin/dishes/${id}`)
export const createAdminDish = (data) => request.post('/api/admin/dishes', data)
export const updateAdminDish = (id, data) => request.put(`/api/admin/dishes/${id}`, data)
export const deleteAdminDish = (id) => request.delete(`/api/admin/dishes/${id}`)
export const setAdminDishStatus = (id, isOnShelf) =>
    request.patch(`/api/admin/dishes/${id}/status`, { isOnShelf })

/* -------------------- 食谱审核 -------------------- */
export const getAdminRecipes = (params) => request.get('/api/admin/recipes', { params })
export const getAdminRecipe = (id) => request.get(`/api/admin/recipes/${id}`)
export const approveAdminRecipe = (id) => request.post(`/api/admin/recipes/${id}/approve`)
export const rejectAdminRecipe = (id, reason) =>
    request.post(`/api/admin/recipes/${id}/reject`, { reason })
export const deleteAdminRecipe = (id) => request.delete(`/api/admin/recipes/${id}`)

/* -------------------- 字典管理 -------------------- */
export const getAdminDictionaries = (params) => request.get('/api/admin/dictionaries', { params })
export const getAdminDictionaryDishes = (id) => request.get(`/api/admin/dictionaries/${id}/dishes`)
export const createAdminDictionary = (data) => request.post('/api/admin/dictionaries', data)
export const updateAdminDictionary = (id, data) => request.put(`/api/admin/dictionaries/${id}`, data)
export const deleteAdminDictionary = (id) => request.delete(`/api/admin/dictionaries/${id}`)
export const approveAdminDictionary = (id) => request.post(`/api/admin/dictionaries/${id}/approve`)
export const rejectAdminDictionary = (id, reason) =>
    request.post(`/api/admin/dictionaries/${id}/reject`, { reason })
export const disableAdminDictionary = (id) => request.post(`/api/admin/dictionaries/${id}/disable`)
export const enableAdminDictionary = (id) => request.post(`/api/admin/dictionaries/${id}/enable`)

/* -------------------- 管理员管理 -------------------- */
export const getAdminUsers = (params) => request.get('/api/admin/users', { params })
export const createAdminUser = (data) => request.post('/api/admin/users', data)
export const updateAdminUser = (id, data) => request.put(`/api/admin/users/${id}`, data)
export const resetAdminUserPassword = (id, password) =>
    request.post(`/api/admin/users/${id}/reset-password`, { password })
export const deleteAdminUser = (id) => request.delete(`/api/admin/users/${id}`)

/* -------------------- 前台用户 -------------------- */
export const getAppUsers = (params) => request.get('/api/admin/app-users', { params })
export const getAppUserDetail = (id) => request.get(`/api/admin/app-users/${id}`)
export const setAppUserStatus = (id, status) =>
    request.patch(`/api/admin/app-users/${id}/status`, { status })
export const deleteAppUser = (id) => request.delete(`/api/admin/app-users/${id}`)

/* -------------------- 系统设置 -------------------- */
export const getAdminSettings = () => request.get('/api/admin/settings')
export const updateAdminSetting = (key, value) =>
    request.put(`/api/admin/settings/${key}`, { value })

/* -------------------- 图片上传（multipart/form-data） -------------------- */
export const uploadImage = (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return request.post('/api/upload/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
    })
}
