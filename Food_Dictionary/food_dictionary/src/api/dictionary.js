import request from '../utils/request.js'

export const dictionaryApi = {
    /* 已审核通过的全部字典（五个维度） */
    list() {
        return request.get('/api/dictionaries')
    },
    /* 当前用户提交的待审核选项 */
    pending() {
        return request.get('/api/dictionaries/pending')
    },
    /* 用户自定义新增（进入 pending，等待后台审核） */
    addCustom(payload) {
        return request.post('/api/dictionaries/custom', payload)
    }
}
