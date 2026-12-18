import { dbToDimension } from './dictionary.js'

export function safeJsonParse(value, fallback) {
  if (value == null) return fallback
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

export function toPublicUser(row) {
  if (!row) return null
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname || row.username,
    avatarType: row.avatar_type,
    avatarValue: row.avatar_value,
    avatar: row.avatar_value,
    securityQuestion: row.security_question,
    status: Boolean(row.status),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

export function toAdmin(row) {
  if (!row) return null
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name || row.username,
    role: row.role,
    status: Boolean(row.status),
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at
  }
}

export function toDictionaryItem(row) {
  if (!row) return null
  const dimKey = dbToDimension(row.dim)
  return {
    id: row.id,
    dim: row.dim,
    dimension: dimKey,
    name: row.name,
    status: row.status,
    sort: row.sort,
    description: row.description || '',
    slot: row.slot || null,
    isSeafood: Boolean(row.is_seafood),
    createdVia: row.created_via,
    createdByUserId: row.created_by_user_id ?? null,
    createdBy: row.created_by_name || '',
    reviewedByAdminId: row.reviewed_by_admin_id ?? null,
    reviewedBy: row.reviewed_by_name || '',
    rejectReason: row.reject_reason || '',
    reviewedAt: row.reviewed_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

export function toSubmission(row) {
  if (!row) return null
  return {
    id: row.id,
    submitterUserId: row.submitter_user_id,
    submitterUsername: row.submitter_username || '',
    submitterNickname: row.submitter_nickname || '',
    author: row.submitter_username || '',
    authorName: row.submitter_nickname || '',
    status: row.status,
    name: row.name,
    emoji: row.emoji,
    image: row.image_url || '',
    imageUrl: row.image_url || '',
    flavorId: row.flavor_id ?? null,
    typeId: row.type_id ?? null,
    flavor: row.flavor_name || '',
    type: row.type_name || '',
    slot: row.type_slot || '',
    difficulty: row.difficulty,
    spicy: row.spicy,
    price: row.price,
    kcal: row.kcal,
    minutes: row.minutes,
    time: row.time_text,
    badge: row.badge,
    cats: safeJsonParse(row.cats_json, []),
    ingredients: safeJsonParse(row.ingredients_json, []),
    scenes: safeJsonParse(row.scenes_json, []),
    tags: safeJsonParse(row.tags_json, []),
    materials: safeJsonParse(row.materials_json, []),
    steps: safeJsonParse(row.steps_json, []),
    tips: safeJsonParse(row.tips_json, []),
    rejectReason: row.reject_reason || '',
    reviewedByAdminId: row.reviewed_by_admin_id ?? null,
    reviewedBy: row.reviewed_by_name || '',
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at || null,
    updatedAt: row.updated_at,
    approvedDishId: row.approved_dish_id ?? null
  }
}

export function toSetting(row) {
  if (!row) return null
  return {
    key: row.setting_key,
    label: row.label,
    value: row.setting_value,
    type: row.value_type,
    options: safeJsonParse(row.options_json, []),
    sort: row.sort,
    updatedAt: row.updated_at
  }
}
