/* ===================================================================
   “全部餐食”页几个筛选维度的候选项
   ---------------------------------------------------------------
   分类 / 口味 / 菜品类型 / 主要食材 / 适用场景 已改为「动态字典」：
   这里保留的静态导出都从 data/dictionary.js 的种子派生，作为兜底；
   页面里真正的候选项请用 stores/dictionary.js（审核通过后才会出现）。
   难度、辣度是固定枚举，仍然写在这里。
   =================================================================== */
import { DICTIONARY_SEED } from './dictionary.js'

const seedNames = (dim) => DICTIONARY_SEED[dim].map((item) => item.name)

export const flavorOptions = seedNames('flavors')
export const ingredientOptions = seedNames('ingredients')
export const sceneOptions = seedNames('scenes')
export const difficultyOptions = ['简单', '中等', '困难']

/* 菜品类型：智能推荐搭配「三菜一汤 / 外卖」时用 */
export const typeOptions = seedNames('dishTypes')

/* 单选维度在开头补一个“全部”，表示不限 */
export const flavorChoices = ['全部', ...flavorOptions]
export const difficultyChoices = ['全部', ...difficultyOptions]

export const sortOptions = [
    { label: '默认排序', value: 'default' },
    { label: '热量：低 → 高', value: 'kcal-asc' },
    { label: '耗时：短 → 长', value: 'time-asc' }
]
