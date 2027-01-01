// [文件说明] 根据默认字典生成的口味/场景选项
import { DICTIONARY_SEED } from './dictionary.js'

// 静态选项数据
const seedNames = (dim) => DICTIONARY_SEED[dim].map((item) => item.name)

// 口味可选项
export const flavorOptions = seedNames('flavors')
// 场景可选项
export const sceneOptions = seedNames('scenes')
// 口味筛选项（含“全部”）
export const flavorChoices = ['全部', ...flavorOptions]
