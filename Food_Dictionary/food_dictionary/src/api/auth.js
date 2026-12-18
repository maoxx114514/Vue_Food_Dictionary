import request from '../utils/request.js'

export const authApi = {
    register(payload) {
        return request.post('/api/auth/register', payload)
    },
    login(payload) {
        return request.post('/api/auth/login', payload)
    },
    me() {
        return request.get('/api/auth/me')
    },
    updateProfile(payload) {
        return request.put('/api/auth/profile', payload)
    },
    changeUsername(payload) {
        return request.put('/api/auth/username', payload)
    },
    changePassword(payload) {
        return request.put('/api/auth/password', payload)
    },
    passwordQuestion(username) {
        return request.get('/api/auth/password-question', { params: { username } })
    },
    resetPassword(payload) {
        return request.post('/api/auth/reset-password', payload)
    }
}
