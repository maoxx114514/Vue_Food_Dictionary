<script setup>
/* ===================================================================
   MyAppUsers.vue —— 前台注册用户管理（MYSQL：app_user / recipe_submission）
   - 列表 / 关键词 / 状态筛选 / 分页走 GET /api/admin/app-users
   - 查看详情走 GET /api/admin/app-users/:id（账号信息 + 上传的食谱）
   - 启用 / 禁用走 PATCH /api/admin/app-users/:id/status
   - 前台用户由前台「注册」页面创建，后台只查看、启用/禁用
   =================================================================== */
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { deleteAppUser, getAppUserDetail, getAppUsers, setAppUserStatus } from '../../api/index.js'
import { canWrite } from '../../utils/adminAuth.js'

const writable = computed(() => canWrite())

const rows = ref([])
const total = ref(0)
const loading = ref(false)
const keyword = ref('')
const statusFilter = ref('all')
const page = ref(1)
const pageSize = 10

async function load() {
    loading.value = true
    try {
        const data = await getAppUsers({
            keyword: keyword.value.trim() || undefined,
            status: statusFilter.value === 'all' ? undefined : statusFilter.value === 'active',
            page: page.value,
            pageSize
        })
        rows.value = (data.items || []).map((item) => ({
            ...item,
            status: Boolean(item.enabled ?? item.status)
        }))
        total.value = Number(data.total || 0)
        if (page.value > 1 && !rows.value.length && total.value > 0) {
            page.value -= 1
            await load()
        }
    } catch (err) {
        ElMessage.error(err?.message || '加载前台用户失败')
    } finally {
        loading.value = false
    }
}

let searchTimer
watch(keyword, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
        page.value = 1
        load()
    }, 300)
})
watch(statusFilter, () => {
    page.value = 1
    load()
})

function resetFilters() {
    if (!keyword.value && statusFilter.value === 'all') return
    keyword.value = ''
    statusFilter.value = 'all'
}

const recipeCount = (row) => Number(row.uploadedCount ?? 0)

async function onStatusChange(row) {
    if (!writable.value) {
        row.status = !row.status
        ElMessage.warning('当前账号没有修改用户状态的权限')
        return
    }
    const next = Boolean(row.status)
    try {
        const res = await setAppUserStatus(row.id, next)
        row.status = Boolean(res?.enabled ?? next)
        ElMessage.success(`用户「${row.username}」已${row.status ? '启用' : '禁用'}`)
    } catch (err) {
        row.status = !next
        ElMessage.error(err?.message || '修改状态失败')
    }
}

async function removeUser(row) {
    if (!writable.value) {
        ElMessage.warning('当前账号没有删除用户的权限')
        return
    }
    try {
        await ElMessageBox.confirm(
            `确定要删除用户「${row.username}」吗？删除后该用户的 ${recipeCount(row)} 条投稿记录、点赞/收藏/浏览记录会一并删除；审核通过的菜品会保留。`,
            '删除前台用户',
            {
                type: 'warning',
                confirmButtonText: '删除',
                cancelButtonText: '取消'
            }
        )
    } catch {
        return
    }
    try {
        const res = await deleteAppUser(row.id)
        ElMessage.success(res?.keptDishes
            ? `已删除用户「${row.username}」，保留 ${res.keptDishes} 道菜品`
            : `已删除用户「${row.username}」`)
        load()
    } catch (err) {
        ElMessage.error(err?.message || '删除用户失败')
    }
}

/* -------------------- 查看详情 -------------------- */
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailUser = ref(null)
const detailRecipes = ref([])
const detailStats = reactive({ total: 0, pending: 0, approved: 0, rejected: 0 })

async function openDetail(row) {
    detailVisible.value = true
    detailLoading.value = true
    detailUser.value = row
    detailRecipes.value = []
    Object.assign(detailStats, { total: 0, pending: 0, approved: 0, rejected: 0 })
    try {
        const data = await getAppUserDetail(row.id)
        detailUser.value = data.user
            ? { ...data.user, status: Boolean(data.user.enabled ?? data.user.status) }
            : row
        detailRecipes.value = data.uploadedRecipes || []
        Object.assign(detailStats, { total: 0, pending: 0, approved: 0, rejected: 0 }, data.stats || {})
    } catch (err) {
        ElMessage.error(err?.message || '加载用户详情失败')
    } finally {
        detailLoading.value = false
    }
}

const recipeStatusLabel = (status) => {
    const map = { pending: '待审核', approved: '已通过', rejected: '已驳回' }
    return map[status] || '待审核'
}
const recipeStatusType = (status) => {
    const map = { pending: 'warning', approved: 'success', rejected: 'danger' }
    return map[status] || 'info'
}

onMounted(() => {
    load()
})
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">前台用户</h2>
                <div class="page-sub">APP USERS · MYSQL</div>
            </div>
            <div class="page-actions">
                <el-tag effect="plain" class="mono">DATA SOURCE: MYSQL</el-tag>
            </div>
        </div>

        <div class="panel">
            <div class="toolbar">
                <div class="toolbar-left">
                    <el-input v-model="keyword" placeholder="搜索账号 / 昵称" clearable class="search-input">
                        <template #prefix>
                            <el-icon><Search /></el-icon>
                        </template>
                    </el-input>

                    <el-select v-model="statusFilter" class="status-select">
                        <el-option label="全部状态" value="all" />
                        <el-option label="正常" value="active" />
                        <el-option label="已禁用" value="disabled" />
                    </el-select>

                    <el-button @click="resetFilters">重置</el-button>
                </div>
                <div class="toolbar-right">
                    <span class="mono total-text">TOTAL {{ total }}</span>
                </div>
            </div>

            <el-table v-loading="loading" :data="rows" row-key="id" style="width: 100%">
                <el-table-column prop="id" label="编号" width="62" align="center" />

                <el-table-column label="账号" min-width="120">
                    <template #default="{ row }">
                        <span class="mono cell-account">{{ row.username }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="昵称" min-width="120">
                    <template #default="{ row }">{{ row.nickname || row.username }}</template>
                </el-table-column>

                <el-table-column prop="securityQuestion" label="密保问题" min-width="170" show-overflow-tooltip />

                <el-table-column label="状态" width="80" align="center">
                    <template #default="{ row }">
                        <el-switch v-model="row.status" :disabled="!writable" @change="onStatusChange(row)" />
                    </template>
                </el-table-column>

                <el-table-column label="注册时间" min-width="160">
                    <template #default="{ row }">
                        <span class="mono cell-time">{{ row.createdAt || '—' }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="上传食谱" width="92" align="center">
                    <template #default="{ row }">
                        <span class="mono cell-count">{{ recipeCount(row) }} 条</span>
                    </template>
                </el-table-column>

                <el-table-column label="操作" width="120" align="center">
                    <template #default="{ row }">
                        <el-button link type="primary" size="small" @click="openDetail(row)">查看</el-button>
                        <el-button v-if="writable" link type="danger" size="small" @click="removeUser(row)">删除</el-button>
                    </template>
                </el-table-column>
            </el-table>

            <div v-if="!loading && !rows.length" class="empty-wrap">
                <el-empty description="没有符合条件的前台用户" :image-size="72" />
            </div>

            <div class="pager">
                <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total"
                    layout="total, prev, pager, next" @current-change="load" />
            </div>

            <div class="table-hint">
                前台用户由前台「注册」创建；这里可查看、启用/禁用和删除。删除用户会一并删除其投稿记录、点赞/收藏/浏览记录，已审核通过的菜品会保留。后台管理员账号请到「管理员管理」。
            </div>
        </div>

        <el-dialog v-model="detailVisible" title="前台用户详情" width="660px" :close-on-click-modal="false">
            <div v-loading="detailLoading">
                <template v-if="detailUser">
                    <el-descriptions :column="2" border>
                        <el-descriptions-item label="账号">
                            <span class="mono cell-account">{{ detailUser.username }}</span>
                        </el-descriptions-item>
                        <el-descriptions-item label="昵称">{{ detailUser.nickname || detailUser.username }}</el-descriptions-item>
                        <el-descriptions-item label="状态">
                            <el-tag size="small" effect="plain" :type="detailUser.status ? 'success' : 'danger'">
                                {{ detailUser.status ? '正常' : '已禁用' }}
                            </el-tag>
                        </el-descriptions-item>
                        <el-descriptions-item label="注册时间">
                            <span class="mono cell-time">{{ detailUser.createdAt || '—' }}</span>
                        </el-descriptions-item>
                        <el-descriptions-item label="密保问题" :span="2">
                            {{ detailUser.securityQuestion || '—' }}
                        </el-descriptions-item>
                    </el-descriptions>

                    <div class="detail-title">
                        上传的食谱（{{ detailStats.total }} 条）
                        <span class="muted">待审 {{ detailStats.pending }} · 通过 {{ detailStats.approved }} · 驳回 {{ detailStats.rejected }}</span>
                    </div>

                    <el-table v-if="detailRecipes.length" :data="detailRecipes" size="small" style="width: 100%">
                        <el-table-column prop="name" label="食谱名称" min-width="150" show-overflow-tooltip />
                        <el-table-column label="提交时间" min-width="150">
                            <template #default="{ row }">
                                <span class="mono cell-time">{{ row.submittedAt || '—' }}</span>
                            </template>
                        </el-table-column>
                        <el-table-column label="审核状态" width="96" align="center">
                            <template #default="{ row }">
                                <el-tag size="small" effect="plain" :type="recipeStatusType(row.status)">
                                    {{ recipeStatusLabel(row.status) }}
                                </el-tag>
                            </template>
                        </el-table-column>
                        <el-table-column label="驳回原因" min-width="150" show-overflow-tooltip>
                            <template #default="{ row }">{{ row.rejectReason || '—' }}</template>
                        </el-table-column>
                    </el-table>
                    <el-empty v-else description="该用户还没有上传过食谱" :image-size="56" />

                    <p class="form-hint">
                        前台用户的密码、密保、头像和昵称都由用户在前台个人中心维护；忘记密码通过前台「密保问题」重置。后台不提供改密码操作，删除用户会一并删除其投稿与互动记录，已审核通过的菜品保留。
                    </p>
                </template>
            </div>

            <template #footer>
                <el-button type="primary" @click="detailVisible = false">关闭</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<style scoped>
.search-input {
    width: 220px;
}

.status-select {
    width: 140px;
}

.total-text {
    font-size: 13.5px;
    letter-spacing: .05em;
    color: var(--el-text-color-secondary);
}

.cell-account {
    color: var(--el-color-primary);
    font-size: 14.5px;
}

.cell-time {
    font-size: 13.5px;
    color: var(--el-text-color-secondary);
}

.cell-count {
    font-size: 14px;
}

.table-hint {
    margin-top: 14px;
    font-size: 13px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
}

.empty-wrap {
    padding: 18px 0 4px;
}

.detail-title {
    margin: 18px 0 10px;
    font-size: 14.5px;
    font-weight: 600;
    color: var(--el-text-color-primary);
}

.muted {
    margin-left: 8px;
    font-size: 13px;
    font-weight: 400;
    color: var(--el-text-color-secondary);
}

.form-hint {
    margin: 14px 0 0;
    font-size: 13px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
}

@media (max-width: 640px) {
    .search-input,
    .status-select {
        width: 100%;
    }
}
</style>
