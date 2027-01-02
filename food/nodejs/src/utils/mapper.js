// [文件说明] 数据库行转换为接口对象/JSON 字段的工具
import { dbToDimension } from './dictionary.js'

// 安全解析 JSON 字段
export function safeJsonParse(value, fallback = []) {
  if (value == null) return fallback
  try {
    const data = typeof value === 'string' ? JSON.parse(value) : value
    return data ?? fallback
  } catch {
    return fallback
  }
}

// 前台用户对象转换
export function toPublicUser(row) {
  if (!row) return null
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    avatar: row.avatar || '/icons/1f464.svg'
  }
}

// 管理员对象转换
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

// 字典项对象转换
export function toDictionaryItem(row) {
  if (!row) return null
  return {
    id: row.id,
    dimension: dbToDimension(row.dim),
    name: row.name,
    description: row.description || '',
    sort: row.sort_no
  }
}

// 食谱投稿对象转换
export function toSubmission(row) {
  if (!row) return null
  // 投稿里的食材按 [{ name, amount }] 保存，统一转成和菜品一致的展示文本
  const rawMaterials = safeJsonParse(row.materials_json)
  const materialItems = (Array.isArray(rawMaterials) ? rawMaterials : [])
    .map((m) => typeof m === 'string'
      ? { name: m, amount: '' }
      : { name: String(m?.name ?? ''), amount: String(m?.amount ?? '') })
    .filter((m) => m.name || m.amount)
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
    scenes: safeJsonParse(row.scenes_json),
    materials: materialItems.map((m) => `${m.name} ${m.amount}`.trim()).filter(Boolean),
    materialItems,
    steps: safeJsonParse(row.steps_json),
    tips: safeJsonParse(row.tips_json),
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
