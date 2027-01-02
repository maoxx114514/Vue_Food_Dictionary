// 字典接口：获取口味和场景
import request from './request.js'

// 后端会返回 { flavors: [...], scenes: [...] }
export const dictApi = {
    list: () => request.get('/api/dictionaries')
}
