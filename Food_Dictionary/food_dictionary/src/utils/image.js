/* ===================================================================
   图片选择小工具：本地选图 → 校验 → 压缩 → DataURL
   - 压缩后得到的数据会再转成 File，通过 multipart/form-data 上传到后端
   - 单张文件大小上限默认 10MB，可由系统设置 uploadLimit 覆盖（传 options.maxFileMb）
   - 压缩后体积控制在 200KB 字符以内，上传更快
   =================================================================== */
export const IMAGE_ACCEPT_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const IMAGE_MAX_FILE = 10 * 1024 * 1024
export const IMAGE_MAX_EDGE = 1200
export const IMAGE_MAX_CHARS = 200 * 1024

function loadImage(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file)
        const img = new Image()
        img.onload = () => {
            URL.revokeObjectURL(url)
            resolve(img)
        }
        img.onerror = () => {
            URL.revokeObjectURL(url)
            reject(new Error('图片解析失败，请换一张图片'))
        }
        img.src = url
    })
}

/**
 * 读取并压缩图片
 * @param {File} file 用户选择的文件
 * @param {{ maxChars?: number, maxEdge?: number, maxFileMb?: number }} [options]
 * @returns {Promise<{ dataUrl: string, width: number, height: number }>}
 */
export async function readImageFile(file, options = {}) {
    if (!file) throw new Error('没有选择图片')
    if (!IMAGE_ACCEPT_TYPES.includes(file.type)) {
        throw new Error('只支持 jpg / png / webp 格式的图片')
    }
    const maxFileMb = Number(options.maxFileMb) > 0 ? Number(options.maxFileMb) : 10
    if (file.size > maxFileMb * 1024 * 1024) {
        throw new Error(`图片不能超过 ${maxFileMb}MB，请换一张小一点的图片`)
    }

    const img = await loadImage(file)
    const maxChars = options.maxChars ?? IMAGE_MAX_CHARS
    const maxEdge = options.maxEdge ?? IMAGE_MAX_EDGE
    const edges = [maxEdge, 900, 700, 560]
    const qualities = [0.85, 0.72, 0.6]

    for (const edge of edges) {
        const scale = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight))
        const width = Math.max(1, Math.round(img.naturalWidth * scale))
        const height = Math.max(1, Math.round(img.naturalHeight * scale))

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        // 铺白底，防止透明 PNG 转 JPG 后发黑
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)

        for (const quality of qualities) {
            let out = canvas.toDataURL('image/webp', quality)
            // 个别浏览器不支持 canvas 导出 webp，退回 jpeg
            if (!out.startsWith('data:image/webp')) {
                out = canvas.toDataURL('image/jpeg', quality)
            }
            if (out.length <= maxChars) {
                return { dataUrl: out, width, height }
            }
        }
    }

    throw new Error('图片体积过大，请换一张更小的图片')
}
