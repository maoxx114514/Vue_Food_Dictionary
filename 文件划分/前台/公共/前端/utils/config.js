// 全局配置和固定选项：接口地址、头像、菜品图标
// 接口基础地址，可在 .env 中通过 VITE_API_BASE_URL 修改
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

// 默认头像和头像选择列表
export const DEFAULT_AVATAR = '/icons/1f464.svg'
export const AVATAR_OPTIONS = [
    '/icons/1f464.svg',
    '/icons/1f9d1-200d-1f373.svg',
    '/icons/1f60b.svg',
    '/icons/1f35c.svg',
    '/icons/1f371.svg',
    '/icons/1f345.svg',
    '/icons/1f957.svg',
    '/icons/1f35d.svg',
    '/icons/1f365.svg'
]

// 默认菜品图标和可选图标列表
export const DEFAULT_DISH_ICON = '/icons/1f37d.svg'
export const DISH_ICON_OPTIONS = [
    '/icons/1f373.svg',
    '/icons/1f372.svg',
    '/icons/1f35c.svg',
    '/icons/1f957.svg',
    '/icons/1f35b.svg',
    '/icons/1f958.svg',
    '/icons/1f357.svg',
    '/icons/1f41f.svg',
    '/icons/1f966.svg',
    '/icons/1f370.svg',
    '/icons/1f963.svg',
    '/icons/1f35d.svg'
]
