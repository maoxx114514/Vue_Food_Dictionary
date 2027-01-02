// 用户互动接口：点赞、收藏、浏览记录
import request from './request.js'

// 这些接口都需要先登录，token 由 request.js 自动带上
export const actionApi = {
    mine: () => request.get('/api/interactions/me'),
    like: (id) => request.post(`/api/interactions/likes/${id}/toggle`),
    favorite: (id) => request.post(`/api/interactions/favorites/${id}/toggle`),
    history: (id) => request.post('/api/interactions/history', { dishId: id }),
    clearHistory: () => request.delete('/api/interactions/history')
}
