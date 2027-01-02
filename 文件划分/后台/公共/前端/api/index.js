// 后台接口统一放在这里，页面只调用下面的方法
import request from '../utils/request.js'

// 登录、当前管理员、退出
export const login = (data) => request.post('/api/admin/auth/login', data)
export const me = () => request.get('/api/admin/auth/me')
export const logout = () => request.post('/api/admin/auth/logout')

// 数据概览
export const getDashboard = () => request.get('/api/admin/dashboard')

// 菜品表单需要的口味、场景选项
export const getDictionaries = () => request.get('/api/dictionaries')

// 菜品管理
export const getDishes = (params) => request.get('/api/admin/dishes', { params })
export const createDish = (data) => request.post('/api/admin/dishes', data)
export const updateDish = (id, data) => request.put(`/api/admin/dishes/${id}`, data)
export const deleteDish = (id) => request.delete(`/api/admin/dishes/${id}`)
export const setDishStatus = (id, isOnShelf) =>
    request.patch(`/api/admin/dishes/${id}/status`, { isOnShelf })

// 标签管理（后端接口仍沿用 dictionaries 这个名字）
export const getTags = (params) => request.get('/api/admin/dictionaries', { params })
export const createTag = (data) => request.post('/api/admin/dictionaries', data)
export const updateTag = (id, data) => request.put(`/api/admin/dictionaries/${id}`, data)
export const deleteTag = (id) => request.delete(`/api/admin/dictionaries/${id}`)

// 食谱审核
export const getRecipes = (params) => request.get('/api/admin/recipes', { params })
export const getRecipe = (id) => request.get(`/api/admin/recipes/${id}`)
export const approveRecipe = (id) => request.post(`/api/admin/recipes/${id}/approve`)
export const rejectRecipe = (id) => request.post(`/api/admin/recipes/${id}/reject`)
export const deleteRecipe = (id) => request.delete(`/api/admin/recipes/${id}`)

// 用户管理（后端接口仍沿用 app-users，表示前台注册用户）
export const getUsers = (params) => request.get('/api/admin/app-users', { params })
export const setUserStatus = (id, status) =>
    request.patch(`/api/admin/app-users/${id}/status`, { status })
export const deleteUser = (id) => request.delete(`/api/admin/app-users/${id}`)

// 上传菜品图片
export const uploadImage = (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return request.post('/api/admin/upload/image', formData)
}
