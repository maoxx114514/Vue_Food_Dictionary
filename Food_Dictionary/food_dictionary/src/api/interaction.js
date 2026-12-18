import request from '../utils/request.js'

export const interactionApi = {
    mine() {
        return request.get('/api/interactions/me')
    },
    toggleLike(dishId) {
        return request.post(`/api/interactions/likes/${dishId}/toggle`)
    },
    toggleFavorite(dishId) {
        return request.post(`/api/interactions/favorites/${dishId}/toggle`)
    },
    recordHistory(dishId) {
        return request.post('/api/interactions/history', { dishId })
    },
    clearHistory() {
        return request.delete('/api/interactions/history')
    }
}
