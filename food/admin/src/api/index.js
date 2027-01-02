// [文件说明] 后台接口封装：登录、统计、菜品、审核、字典、用户与上传
import request from '../utils/request.js'
// 后台登录、当前管理员和退出接口
export const adminLogin = (data) => request.post('/api/admin/auth/login', data)
// 后台登录、当前管理员和退出接口
export const adminMe = () => request.get('/api/admin/auth/me')
// 后台登录、当前管理员和退出接口
export const adminLogout = () => request.post('/api/admin/auth/logout')
// 读取前台字典
export const getPublicDictionaries = () => request.get('/api/dictionaries')
// 后台数据概览
export const getDashboard = () => request.get('/api/admin/dashboard')
// 后台菜品接口
export const getAdminDishes = (params) => request.get('/api/admin/dishes', { params })
// 后台菜品接口
export const getAdminDish = (id) => request.get('/api/admin/dishes/' + id)
// 后台菜品接口
export const createAdminDish = (data) => request.post('/api/admin/dishes', data)
// 后台菜品接口
export const updateAdminDish = (id, data) => request.put('/api/admin/dishes/' + id, data)
// 后台菜品接口
export const deleteAdminDish = (id) => request.delete('/api/admin/dishes/' + id)
// 后台菜品接口
export const setAdminDishStatus = (id, isOnShelf) => request.patch('/api/admin/dishes/' + id + '/status', { isOnShelf })
// 后台食谱审核接口
export const getAdminRecipes = (params) => request.get('/api/admin/recipes', { params })
// 后台食谱审核接口
export const getAdminRecipe = (id) => request.get('/api/admin/recipes/' + id)
// 后台食谱审核接口
export const approveAdminRecipe = (id) => request.post('/api/admin/recipes/' + id + '/approve')
// 后台食谱审核接口
export const rejectAdminRecipe = (id, reason) => request.post('/api/admin/recipes/' + id + '/reject', { reason })
// 后台删除食谱投稿
export const deleteAdminRecipe = (id) => request.delete('/api/admin/recipes/' + id)
// 后台字典接口
export const getAdminDictionaries = (params) => request.get('/api/admin/dictionaries', { params })
// 后台字典接口
export const getAdminDictionaryDishes = (id) => request.get('/api/admin/dictionaries/' + id + '/dishes')
// 后台字典接口
export const createAdminDictionary = (data) => request.post('/api/admin/dictionaries', data)
// 后台字典接口
export const updateAdminDictionary = (id, data) => request.put('/api/admin/dictionaries/' + id, data)
// 后台字典接口
export const deleteAdminDictionary = (id) => request.delete('/api/admin/dictionaries/' + id)
// 后台管理员账号接口
export const getAdminUsers = (params) => request.get('/api/admin/users', { params })
// 后台管理员账号接口
export const createAdminUser = (data) => request.post('/api/admin/users', data)
// 后台管理员账号接口
export const updateAdminUser = (id, data) => request.put('/api/admin/users/' + id, data)
// 后台管理员账号接口
export const resetAdminUserPassword = (id, password) => request.post('/api/admin/users/' + id + '/reset-password', { password })
// 后台管理员账号接口
export const deleteAdminUser = (id) => request.delete('/api/admin/users/' + id)
// 后台前台用户接口
export const getAppUsers = (params) => request.get('/api/admin/app-users', { params })
// 后台前台用户接口
export const getAppUserDetail = (id) => request.get('/api/admin/app-users/' + id)
// 后台前台用户接口
export const setAppUserStatus = (id, status) => request.patch('/api/admin/app-users/' + id + '/status', { status })
// 后台前台用户接口
export const deleteAppUser = (id) => request.delete('/api/admin/app-users/' + id)
// 上传原图（multipart/form-data，不压缩）
// 图片上传接口
export const uploadAdminImage = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return request.post('/api/admin/upload/image', formData)
}
