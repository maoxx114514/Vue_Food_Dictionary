/* ===================================================================
   动态字典（菜品属性候选项）的种子数据与工具
   ---------------------------------------------------------------
   为什么要单独放一份字典：
   - 分类 / 口味 / 菜品类型 / 主要食材 / 适用场景 以前写死在 options.js，
     想加一个「麻辣」口味都得改代码；现在改成可扩展的字典：
     用户上传食谱时可以临时新增选项 → 新选项状态是 pending（待审核），
     当前表单里马上能用；等后台通过审核后才会进入前台筛选 / 推荐。
   - 菜品类型额外带一个 slot（推荐角色）：智能推荐不再按名称「汤品」判断，
     而是按角色 soup / staple / meat / veg / dessert / other 搭配，
     以后后台新增一个「卤味（荤菜）」也能被三菜一汤认出来。
   - 食材额外带一个 seafood——「不要海鲜」忌口靠它 + 关键词来识别。

   当前实现：这批常量仅作为前端兜底展示与维度元数据；真正的字典数据
   从后端 GET /api/dictionaries 读取。用户自定义选项调用
   POST /api/dictionaries/custom 写入数据库（pending），后台审核通过后
   才会进入前台筛选 / 推荐的已通过列表。
   =================================================================== */

/* 字典的五个维度 */
export const DICTIONARY_DIMENSIONS = [
    { key: 'categories', label: '分类', desc: '首页 / 全部餐食里的分类标签（可多选）', multi: true },
    { key: 'flavors', label: '口味', desc: '口味偏好与筛选（单选）', multi: false },
    { key: 'dishTypes', label: '菜品类型', desc: '智能推荐搭配用的类型（单选，带推荐角色）', multi: false },
    { key: 'ingredients', label: '主要食材', desc: '全部餐食按食材筛选、智能推荐忌口（可多选）', multi: true },
    { key: 'scenes', label: '适用场景', desc: '早餐 / 下饭 / 宴客等场景标签（可多选）', multi: true }
]

/* 菜品类型对应的「推荐角色」：智能推荐按这个判断荤菜 / 素菜 / 汤品 / 主食 */
export const SLOT_OPTIONS = [
    { value: 'staple', label: '主食', desc: '米饭、面、粥等主食；外卖必需' },
    { value: 'meat', label: '荤菜', desc: '三菜一汤里尽量包含一道' },
    { value: 'veg', label: '素菜', desc: '三菜一汤里尽量包含一道；外卖可当配菜' },
    { value: 'soup', label: '汤品', desc: '三菜一汤里的那一道汤' },
    { value: 'dessert', label: '甜品', desc: '饭后甜点 / 下午茶' },
    { value: 'other', label: '其他', desc: '其他菜（可当三菜一汤的菜 / 外卖配菜）' }
]

export const SLOT_LABEL = Object.fromEntries(SLOT_OPTIONS.map((s) => [s.value, s.label]))

/* 名称里出现这些词时，自动把食材标记为海鲜类（「不要海鲜」忌口用） */
export const SEAFOOD_KEYWORDS = [
    '水产', '海鲜', '鱼', '虾', '蟹', '贝', '鱿', '章鱼', '乌贼',
    '牡蛎', '生蚝', '蛤', '蛏', '螺', '鲍', '海参', '龙虾', '扇贝',
    '海蜇', '鱼露', '虾皮', '虾米'
]

export function isSeafoodName(name) {
    const text = String(name || '').trim()
    if (!text) return false
    return SEAFOOD_KEYWORDS.some((word) => text.includes(word))
}

/* 种子定义：每一个维度的默认选项（status: approved 已通过） */
const seedSpec = {
    categories: [
        { name: '减脂', desc: '低脂高蛋白，健身人群优先' },
        { name: '清淡', desc: '少油少盐，口味清淡' },
        { name: '快手早餐', desc: '10 分钟就能搞定' },
        { name: '香辣', desc: '重口下饭' },
        { name: '汤品', desc: '暖胃、适合秋冬' },
        { name: '甜品', desc: '下午茶与饭后甜点' }
    ],
    flavors: [
        { name: '清淡', desc: '少油少盐，突出食材本味' },
        { name: '咸鲜', desc: '咸香鲜美，家常主流口味' },
        { name: '酸甜', desc: '酸甜开胃' },
        { name: '香辣', desc: '香辣过瘾，下饭首选' },
        { name: '甜香', desc: '香甜软糯' }
    ],
    dishTypes: [
        { name: '主食', slot: 'staple', desc: '米饭、面、粥等' },
        { name: '荤菜', slot: 'meat', desc: '以肉、蛋、水产为主的菜' },
        { name: '素菜', slot: 'veg', desc: '以蔬菜、豆制品为主的菜' },
        { name: '汤品', slot: 'soup', desc: '各种汤羹' },
        { name: '甜品', slot: 'dessert', desc: '甜点 / 饮品' }
    ],
    ingredients: [
        { name: '鸡肉' }, { name: '畜肉' }, { name: '水产', seafood: true },
        { name: '蛋类' }, { name: '奶制品' }, { name: '豆类' },
        { name: '蔬菜' }, { name: '菌菇' }, { name: '主食' }, { name: '薯类' }
    ],
    scenes: [
        { name: '早餐' }, { name: '午餐' }, { name: '晚餐' }, { name: '夜宵' },
        { name: '下午茶' }, { name: '下饭' }, { name: '减脂' }, { name: '宴客' }
    ]
}

export const DICTIONARY_SEED = Object.fromEntries(
    Object.entries(seedSpec).map(([dim, list]) => [
        dim,
        list.map((item, index) => ({
            id: `${dim}-${index + 1}`,
            name: item.name,
            status: 'approved',
            sort: index + 1,
            desc: item.desc || '',
            ...(item.slot ? { slot: item.slot } : {}),
            ...(dim === 'ingredients' ? { seafood: item.seafood ?? false } : {}),
            createdBy: '系统',
            createdAt: '2026-12-14 20:00'
        }))
    ])
)

/* 旧选项 → 推荐角色 的兜底映射（万一菜品类型还没配上 slot） */
export const LEGACY_TYPE_SLOT = {
    '主食': 'staple',
    '荤菜': 'meat',
    '素菜': 'veg',
    '汤品': 'soup',
    '甜品': 'dessert'
}
