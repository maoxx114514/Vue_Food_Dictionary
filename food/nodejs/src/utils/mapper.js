// 数据库行转换成前端接口需要的对象
import { normalizeDim } from './dict.js'

// 安全解析 JSON 字段，解析失败时使用默认值
function parseJson(value, fallback = []) {
  if (value == null) return fallback
  try {
    const data = typeof value === 'string' ? JSON.parse(value) : value
    return data ?? fallback
  } catch {
    return fallback
  }
}

// 前台用户
export function toUser(row) {
  if (!row) return null
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    avatar: row.avatar || '/icons/1f464.svg'
  }
}

// 后台管理员
export function toAdmin(row) {
  if (!row) return null
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    status: Boolean(row.status),
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at
  }
}

// 标签（口味/场景）
export function toDictItem(row) {
  if (!row) return null
  return {
    id: row.id,
    dimension: normalizeDim(row.dim),
    name: row.name,
    description: row.description || '',
    sort: row.sort_no
  }
}

// 食谱投稿
export function toRecipe(row) {
  if (!row) return null
  const rawMaterials = parseJson(row.materials_json)
  const materialItems = (Array.isArray(rawMaterials) ? rawMaterials : [])
    .map((item) => typeof item === 'string'
      ? { name: item, amount: '' }
      : { name: String(item?.name ?? ''), amount: String(item?.amount ?? '') })
    .filter((item) => item.name || item.amount)

  return {
    id: row.id,
    status: row.status,
    name: row.name,
    icon: row.icon || '/icons/1f37d.svg',
    imageUrl: row.image_url || '',
    flavorId: row.flavor_id,
    flavor: row.flavor_name || '',
    kcal: row.kcal,
    minutes: row.minutes,
    scenes: parseJson(row.scenes_json),
    materials: materialItems.map((item) => `${item.name} ${item.amount}`.trim()).filter(Boolean),
    materialItems,
    steps: parseJson(row.steps_json),
    tips: parseJson(row.tips_json),
    rejectReason: row.reject_reason || '',
    reviewedByAdminId: row.reviewed_by_admin_id,
    approvedDishId: row.approved_dish_id,
    submitterUserId: row.submitter_user_id,
    submitterUsername: row.submitter_username || '',
    submitterNickname: row.submitter_nickname || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    reviewedAt: row.reviewed_at
  }
}
