/* ===================================================================
   本地 SVG 图标映射
   菜品 / 头像数据里的 emoji 字符串只是「图标关键字」（比如 '🍗'）：
   显示时不再让系统渲染 emoji 字符，而是映射到 public/icons/emoji/ 下的本地 SVG，
   这样即使没有 Segoe UI Emoji 等彩色 emoji 字体的 Win7 也能正常显示。
   以后接后端 / 数据库时，emoji 字段可以继续存这些字符串，也可以改存图标 key。
   =================================================================== */

/* 上传食谱 / 后台菜品可选的图标（顺序即展示顺序） */
export const DISH_ICON_PRESETS = [
    '🍳', '🍲', '🍜', '🥗', '🍛', '🥘', '🍗', '🐟', '🥦', '🍰', '🥣', '🍱'
]

/* 默认 / 未知 emoji 的回退图标（餐具盘） */
export const FALLBACK_DISH_ICON = '🍽️'

/* 已内置 SVG 的图标 key：把 emoji 的 Unicode 码点拼起来，去掉变体选择符 FE0F */
const SUPPORTED_KEYS = new Set([
    '1f464', '1f35c', '1f957', '1f371', '1f373', '1f345', '1f966', '1f357',
    '1f35a', '1f375', '1f9d1-200d-1f373', '1f60b',
    '1f372', '1f35b', '1f958', '1f41f', '1f370', '1f963',
    '1f364', '1f360', '1f33d', '1f361', '1f336', '1f954', '1f969', '1f36e',
    '1f365', '1f35d', '1f350', '1f37d', '1f44d', '1f4a1', '1f5bc'
])

/* emoji 字符串 → 码点 key（例如 '🌶️' → '1f336'，'🧑‍🍳' → '1f9d1-200d-1f373'） */
export function emojiToKey(name) {
    if (!name) return ''
    return Array.from(String(name).trim())
        .filter((ch) => ch.codePointAt(0) !== 0xfe0f)
        .map((ch) => ch.codePointAt(0).toString(16))
        .join('-')
}

/* 图标在本地的访问路径（找不到时回退到默认餐具盘） */
export function emojiIconSrc(name) {
    const key = emojiToKey(name)
    const finalKey = SUPPORTED_KEYS.has(key) ? key : emojiToKey(FALLBACK_DISH_ICON)
    return `/icons/emoji/${finalKey}.svg`
}
