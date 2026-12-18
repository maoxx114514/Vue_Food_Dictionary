import request from '../utils/request.js'

export const settingsApi = {
    publicSettings() {
        return request.get('/api/settings')
    }
}
