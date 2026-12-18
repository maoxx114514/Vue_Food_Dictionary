/* ===================================================================
   头像小工具
   头像字段 avatar 是一段字符串：
   - 预设头像：一个 emoji 字符串（比如 '👤'、'🍜'），仅作图标关键字，
     显示时由 EmojiIcon 组件映射到 public/icons/emoji/ 下的本地 SVG（不依赖系统 emoji 字体）
   - 上传图片：data:image/... 开头的 DataURL（由 FileReader 读取后得到），直接显示为图片
   这里统一放默认值、预设列表和判断方法，Home / Profile / user store 共用
   =================================================================== */
export const DEFAULT_AVATAR = '👤'

export const avatarEmojis = [
    '👤', '🍜', '🥗', '🍱', '🍳', '🍅',
    '🥦', '🍗', '🍚', '🍵', '🧑‍🍳', '😋'
]

/* 是不是图片类型的头像（DataURL 或 http/相对地址） */
export function isImageAvatar(value) {
    return typeof value === 'string' && (
        value.startsWith('data:image/') ||
        value.startsWith('http://') ||
        value.startsWith('https://') ||
        value.startsWith('/')
    )
}
