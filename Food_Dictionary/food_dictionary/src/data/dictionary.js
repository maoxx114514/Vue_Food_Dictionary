// [文件说明] 前端默认字典（口味/场景）及图标等静态数据
// 默认口味/场景字典种子数据
export const DICTIONARY_DIMENSIONS = [
    { key: 'flavors', label: '口味', desc: '菜品口味标签（单选）', multi: false },
    { key: 'scenes', label: '适用场景', desc: '早餐 / 下饭 / 宴客等场景标签（可多选）', multi: true }
]

// 静态选项数据
const seedSpec = {
    flavors: [
        { name: '清淡', desc: '少油少盐，突出食材本味' },
        { name: '咸鲜', desc: '咸香鲜美，家常主流口味' },
        { name: '酸甜', desc: '酸甜开胃' },
        { name: '香辣', desc: '香辣过瘾，下饭首选' },
        { name: '甜香', desc: '香甜软糯' },
        { name: '麻辣', desc: '麻香浓郁，重口过瘾' }
    ],
    scenes: [
        { name: '早餐' }, { name: '午餐' }, { name: '晚餐' },
        { name: '夜宵' }, { name: '下午茶' }, { name: '下饭' },
        { name: '减脂' }, { name: '宴客' }
    ]
}

// 默认口味/场景字典种子数据
export const DICTIONARY_SEED = Object.fromEntries(
    Object.entries(seedSpec).map(([dim, list]) => [
        dim,
        list.map((item, index) => ({
            id: `${dim}-${index + 1}`,
            name: item.name,
            status: 'approved',
            sort: index + 1,
            desc: item.desc || '',
            createdBy: '系统',
            createdAt: '2026-12-14 20:00'
        }))
    ])
)
