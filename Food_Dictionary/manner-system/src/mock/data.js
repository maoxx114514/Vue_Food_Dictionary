/* ===================================================================
   管理后台 · 字典维度常量
   说明：本文件只保留字典管理页面使用的维度与推荐角色常量；
   所有业务数据（菜品、后台管理员、前台用户、系统设置、食谱投稿、字典项）
   都已经通过 Axios 调用 Express + MySQL 后端，实际数据存于数据库。
   =================================================================== */

export const DICTIONARY_DIMENSIONS = [
    { key: 'categories', label: '分类', desc: '首页 / 全部餐食里的分类标签（可多选）', prefix: 'cat' },
    { key: 'flavors', label: '口味', desc: '口味偏好与筛选（单选）', prefix: 'flavor' },
    { key: 'dishTypes', label: '菜品类型', desc: '智能推荐搭配用的类型（单选，带推荐角色）', prefix: 'type' },
    { key: 'ingredients', label: '主要食材', desc: '全部餐食按食材筛选、智能推荐忌口（可多选）', prefix: 'ing' },
    { key: 'scenes', label: '适用场景', desc: '早餐 / 下饭 / 宴客等场景标签（可多选）', prefix: 'scene' }
]

export const SLOT_OPTIONS = [
    { value: 'staple', label: '主食', desc: '米饭、面、粥等主食；外卖必需' },
    { value: 'meat', label: '荤菜', desc: '三菜一汤里尽量包含一道' },
    { value: 'veg', label: '素菜', desc: '三菜一汤里尽量包含一道；外卖可当配菜' },
    { value: 'soup', label: '汤品', desc: '三菜一汤里的那一道汤' },
    { value: 'dessert', label: '甜品', desc: '饭后甜点 / 下午茶' },
    { value: 'other', label: '其他', desc: '其他菜（可当三菜一汤的菜 / 外卖配菜）' }
]

export const SLOT_LABEL = Object.fromEntries(SLOT_OPTIONS.map((s) => [s.value, s.label]))
