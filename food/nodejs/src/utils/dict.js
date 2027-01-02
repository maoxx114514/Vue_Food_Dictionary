// 标签分类：flavors = 口味，scenes = 场景
export const DIM_LABEL = { flavors: '口味', scenes: '场景' }

const ALIASES = {
  flavors: 'flavors',
  flavor: 'flavors',
  口味: 'flavors',
  scenes: 'scenes',
  scene: 'scenes',
  场景: 'scenes'
}

// 把 flavors / flavor / 口味 等写法统一成 flavors 或 scenes
export function normalizeDim(value) {
  const raw = String(value ?? '').trim()
  const key = ALIASES[raw] || ALIASES[raw.toLowerCase()]
  if (!key) throw new Error('不支持的标签分类')
  return key
}
