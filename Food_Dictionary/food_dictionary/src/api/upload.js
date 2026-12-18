import request from '../utils/request.js'

/* 上传图片（multipart/form-data，字段名 file），返回 { url: '/uploads/...' } */
export function uploadImage(file) {
    const form = new FormData()
    form.append('file', file)
    return request.post('/api/upload/image', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
    })
}
