// 我的食谱接口：列表、详情、新增、修改、删除
import request from './request.js'

// 每个方法对应后端的一个接口
export const recipeApi = {
    list: () => request.get('/api/recipes/mine'),
    detail: (id) => request.get(`/api/recipes/mine/${id}`),
    create: (data) => request.post('/api/recipes', data),
    update: (id, data) => request.put(`/api/recipes/${id}`, data),
    remove: (id) => request.delete(`/api/recipes/${id}`)
}
