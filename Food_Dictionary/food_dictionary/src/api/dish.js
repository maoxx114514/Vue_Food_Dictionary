import request from '../utils/request.js'

/* 公共菜品接口：GET /api/dishes?page=1&pageSize=100 */
export function getDishes(params = {}) {
    return request.get('/api/dishes', { params })
}

export function getDishById(id) {
    return request.get(`/api/dishes/${id}`)
}
