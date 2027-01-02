// 菜品接口
import request from './request.js'

// list 用于获取菜品列表，params 可以传分页参数
export const dishApi = {
    list: (params = {}) => request.get('/api/dishes', { params })
}
