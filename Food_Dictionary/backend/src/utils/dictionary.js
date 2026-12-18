/* 字典维度：前端使用 categories / flavors / dishTypes / ingredients / scenes，
   数据库 ENUM 使用 categories / flavors / dish_types / ingredients / scenes */

export const DIM_KEYS = ['categories', 'flavors', 'dishTypes', 'ingredients', 'scenes']

export const DIM_TO_DB = {
  categories: 'categories',
  flavors: 'flavors',
  dishTypes: 'dish_types',
  ingredients: 'ingredients',
  scenes: 'scenes'
}

export const DB_TO_DIM = {
  categories: 'categories',
  flavors: 'flavors',
  dish_types: 'dishTypes',
  ingredients: 'ingredients',
  scenes: 'scenes'
}

export const DIM_LABEL = {
  categories: '分类',
  flavors: '口味',
  dishTypes: '菜品类型',
  ingredients: '主要食材',
  scenes: '适用场景'
}

export const DB_DIM_LABEL = {
  categories: '分类',
  flavors: '口味',
  dish_types: '菜品类型',
  ingredients: '主要食材',
  scenes: '适用场景'
}

export const SLOTS = ['staple', 'meat', 'veg', 'soup', 'dessert', 'other']

export const SLOT_LABEL = {
  staple: '主食',
  meat: '荤菜',
  veg: '素菜',
  soup: '汤品',
  dessert: '甜品',
  other: '其他'
}

export const DIFFICULTIES = ['简单', '中等', '困难']

export const DICTIONARY_STATUSES = ['pending', 'approved', 'rejected', 'disabled']

export function normalizeDimension(value) {
  if (value == null) return null
  const raw = String(value).trim()
  if (DIM_KEYS.includes(raw)) return raw
  if (Object.prototype.hasOwnProperty.call(DB_TO_DIM, raw)) return DB_TO_DIM[raw]
  if (raw === 'dishTypes' || raw === 'dishtypes' || raw === 'dish_types') return 'dishTypes'
  return null
}

export function dimensionToDb(dimKey) {
  return DIM_TO_DB[dimKey] || null
}

export function dbToDimension(dbDim) {
  return DB_TO_DIM[dbDim] || dbDim
}
