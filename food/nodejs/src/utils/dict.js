// [文件说明] 字典维度常量与数据库字段名转换
// 常量配置
export const DIM_KEYS = ['flavors', 'scenes']
// 常量配置
export const DIM_LABEL = { flavors: '口味', scenes: '场景' }

// 规范化字典维度名称
export function normalizeDimension(value) {
  const raw = String(value ?? '').trim()
  const map = {
    flavors: 'flavors', flavor: 'flavors', 口味: 'flavors',
    scenes: 'scenes', scene: 'scenes', 场景: 'scenes'
  }
  const key = map[raw] || map[raw.toLowerCase()]
  if (!key) throw new Error('不支持的字典维度')
  return key
}

// 字典维度转数据库字段值
export function dimensionToDb(dimKey) {
  return normalizeDimension(dimKey)
}

// 数据库字段值转字典维度
export function dbToDimension(dim) {
  return normalizeDimension(dim)
}
