// 图片上传接口
import request from './request.js'

// 使用 FormData 上传原始图片文件
export const uploadApi = {
    image(file) {
        const data = new FormData()
        data.append('file', file)
        return request.post('/api/upload/image', data)
    }
}
