import request from '../utils/request.js'

export const recipeApi = {
    mine() {
        return request.get('/api/recipes/mine')
    },
    detail(id) {
        return request.get(`/api/recipes/mine/${id}`)
    },
    create(payload) {
        return request.post('/api/recipes', payload)
    },
    update(id, payload) {
        return request.put(`/api/recipes/${id}`, payload)
    },
    remove(id) {
        return request.delete(`/api/recipes/${id}`)
    }
}
