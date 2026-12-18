<script setup>
/* ===================================================================
   MyUsers.vue —— 后台管理员账号管理（MYSQL：admin_user）
   - 超级管理员（super_admin）可新增 / 编辑 / 重置密码 / 删除
   - 内容运营（editor）、只读访客（guest）只能查看
   - 内置保护：不能删除/停用当前登录账号，至少保留一个启用的超级管理员
   =================================================================== */
import { ref, reactive, computed, watch, nextTick, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
    createAdminUser,
    deleteAdminUser,
    getAdminUsers,
    resetAdminUserPassword,
    updateAdminUser
} from '../../api/index.js'
import { canWrite, isSuperAdmin } from '../../utils/adminAuth.js'

const superAdmin = ref(isSuperAdmin())
const writable = computed(() => canWrite())

const roleOptions = [
    { label: '超级管理员', value: 'super_admin' },
    { label: '内容运营', value: 'editor' },
    { label: '只读访客', value: 'guest' }
]
const roleLabel = (role) => roleOptions.find((r) => r.value === role)?.label || role
const roleType = (role) => {
    const map = { super_admin: 'warning', editor: 'primary', guest: 'info' }
    return map[role] || 'info'
}

/* -------------------- 列表 / 筛选 / 分页 -------------------- */
const rows = ref([])
const total = ref(0)
const loading = ref(false)
const keyword = ref('')
const roleFilter = ref('all')
const statusFilter = ref('all')
const page = ref(1)
const pageSize = 10

const stats = ref({ total: 0, active: 0, super: 0 })

async function load() {
    loading.value = true
    try {
        const data = await getAdminUsers({
            keyword: keyword.value.trim() || undefined,
            role: roleFilter.value === 'all' ? undefined : roleFilter.value,
            status: statusFilter.value === 'all' ? undefined : statusFilter.value === 'active',
            page: page.value,
            pageSize
        })
        rows.value = data.items || []
        total.value = Number(data.total || 0)
        if (page.value > 1 && !rows.value.length && total.value > 0) {
            page.value -= 1
            await load()
        }
    } catch (err) {
        ElMessage.error(err?.message || '加载管理员失败')
    } finally {
        loading.value = false
    }
}

async function loadStats() {
    try {
        const data = await getAdminUsers({ page: 1, pageSize: 100 })
        const items = data.items || []
        stats.value = {
            total: Number(data.total || items.length),
            active: items.filter((i) => i.status).length,
            super: items.filter((i) => i.role === 'super_admin').length
        }
    } catch {
        /* 统计失败不影响列表 */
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
watch([roleFilter, statusFilter], () => {
    page.value = 1
    load()
})

function resetFilters() {
    if (keyword.value === '' && roleFilter.value === 'all' && statusFilter.value === 'all') return
    keyword.value = ''
    roleFilter.value = 'all'
    statusFilter.value = 'all'
}

/* -------------------- 新增 / 编辑弹窗 -------------------- */
const dialogVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const formRef = ref()
const form = reactive({
    id: null,
    username: '',
    displayName: '',
    password: '',
    confirmPassword: '',
    role: 'editor',
    status: true,
    isSelf: false
})

const rules = computed(() => ({
    username: isEdit.value
        ? []
        : [
            { required: true, message: '请输入账号', trigger: 'blur' },
            { pattern: /^[\u4e00-\u9fa5A-Za-z0-9_]{2,16}$/, message: '2~16 位，中文/字母/数字/下划线', trigger: 'blur' }
        ],
    displayName: [
        { required: true, message: '请输入显示名称', trigger: 'blur' },
        { max: 20, message: '显示名称最多 20 个字', trigger: 'blur' }
    ],
    password: isEdit.value
        ? []
        : [
            { required: true, message: '请输入初始密码', trigger: 'blur' },
            { min: 6, max: 20, message: '密码长度 6~20 位', trigger: 'blur' }
        ]
}))

const confirmRule = computed(() => ({
    validator: (_rule, value, callback) => {
        if (isEdit.value) return callback()
        if (!value) return callback(new Error('请再次输入密码'))
        if (value !== form.password) return callback(new Error('两次输入的密码不一致'))
        return callback()
    },
    trigger: 'blur'
}))

function openAdd() {
    if (!superAdmin.value) {
        ElMessage.warning('只有超级管理员可以新增管理员账号')
        return
    }
    isEdit.value = false
    Object.assign(form, {
        id: null,
        username: '',
        displayName: '',
        password: '',
        confirmPassword: '',
        role: 'editor',
        status: true,
        isSelf: false
    })
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row) {
    if (!superAdmin.value) {
        ElMessage.warning('只有超级管理员可以编辑管理员账号')
        return
    }
    isEdit.value = true
    Object.assign(form, {
        id: row.id,
        username: row.username,
        displayName: row.displayName || row.username,
        password: '',
        confirmPassword: '',
        role: row.role,
        status: Boolean(row.status),
        isSelf: Boolean(row.isSelf)
    })
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

async function submit() {
    if (!superAdmin.value) {
        ElMessage.warning('只有超级管理员可以保存管理员账号')
        return
    }
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    saving.value = true
    try {
        if (isEdit.value) {
            await updateAdminUser(form.id, {
                displayName: form.displayName,
                role: form.role,
                status: form.status
            })
            ElMessage.success(`已更新账号「${form.username}」`)
        } else {
            await createAdminUser({
                username: form.username,
                password: form.password,
                displayName: form.displayName,
                role: form.role,
                status: form.status
            })
            ElMessage.success(`已新增账号「${form.username}」`)
            page.value = 1
        }
        dialogVisible.value = false
        await Promise.all([load(), loadStats()])
    } catch (err) {
        ElMessage.error(err?.message || '保存管理员失败')
    } finally {
        saving.value = false
    }
}

/* -------------------- 启用 / 停用 -------------------- */
async function onStatusChange(row) {
    if (!superAdmin.value) {
        row.status = !row.status
        ElMessage.warning('只有超级管理员可以启用/停用管理员账号')
        return
    }
    const next = Boolean(row.status)
    try {
        await updateAdminUser(row.id, {
            displayName: row.displayName,
            role: row.role,
            status: next
        })
        ElMessage.success(`账号「${row.username}」已${next ? '启用' : '停用'}`)
        loadStats()
    } catch (err) {
        row.status = !next
        ElMessage.error(err?.message || '修改状态失败')
    }
}

/* -------------------- 重置密码 -------------------- */
const resetVisible = ref(false)
const resetRow = ref(null)
const resetFormRef = ref()
const resetForm = reactive({ password: '', confirm: '' })
const resetRules = {
    password: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, max: 20, message: '密码长度 6~20 位', trigger: 'blur' }
    ],
    confirm: [
        { required: true, message: '请再次输入新密码', trigger: 'blur' },
        {
            validator: (_rule, value, callback) => {
                if (value !== resetForm.password) return callback(new Error('两次输入的密码不一致'))
                return callback()
            },
            trigger: 'blur'
        }
    ]
}
const resetSaving = ref(false)

function openReset(row) {
    if (!superAdmin.value) {
        ElMessage.warning('只有超级管理员可以重置密码')
        return
    }
    resetRow.value = row
    resetForm.password = ''
    resetForm.confirm = ''
    resetVisible.value = true
    nextTick(() => resetFormRef.value?.clearValidate())
}

async function submitReset() {
    const valid = await resetFormRef.value.validate().catch(() => false)
    if (!valid || !resetRow.value) return
    resetSaving.value = true
    try {
        await resetAdminUserPassword(resetRow.value.id, resetForm.password)
        ElMessage.success(`已重置「${resetRow.value.username}」的密码`)
        resetVisible.value = false
    } catch (err) {
        ElMessage.error(err?.message || '重置密码失败')
    } finally {
        resetSaving.value = false
    }
}

/* -------------------- 删除 -------------------- */
async function onDelete(row) {
    if (!superAdmin.value) {
        ElMessage.warning('只有超级管理员可以删除管理员账号')
        return
    }
    try {
        await ElMessageBox.confirm(
            `确定删除管理员账号「${row.username}」吗？删除后无法恢复。`,
            '删除确认',
            { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
        )
    } catch {
        return
    }
    try {
        await deleteAdminUser(row.id)
        if (rows.value.length === 1 && page.value > 1) page.value -= 1
        ElMessage.success('已删除')
        await Promise.all([load(), loadStats()])
    } catch (err) {
        ElMessage.error(err?.message || '删除失败')
    }
}

onMounted(() => {
    superAdmin.value = isSuperAdmin()
    load()
    loadStats()
})
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">管理员管理</h2>
                <div class="page-sub">ADMIN ACCOUNTS · MYSQL</div>
            </div>
            <div class="page-actions">
                <el-tag effect="plain" class="mono">DATA SOURCE: MYSQL</el-tag>
            </div>
        </div>

        <div class="panel">
            <div class="stat-row">
                <div class="stat-chip">
                    <span class="stat-label">管理员总数</span>
                    <strong class="mono">{{ stats.total }}</strong>
                </div>
                <div class="stat-chip">
                    <span class="stat-label">已启用</span>
                    <strong class="mono">{{ stats.active }}</strong>
                </div>
                <div class="stat-chip">
                    <span class="stat-label">超级管理员</span>
                    <strong class="mono">{{ stats.super }}</strong>
                </div>
                <div v-if="!superAdmin" class="stat-tip">
                    当前账号不是超级管理员，只能查看（涉及写操作请使用超级管理员）。
                </div>
            </div>

            <div class="toolbar">
                <div class="toolbar-left">
                    <el-input v-model="keyword" placeholder="搜索账号 / 显示名称" clearable style="width: 220px">
                        <template #prefix>
                            <el-icon><Search /></el-icon>
                        </template>
                    </el-input>

                    <el-select v-model="roleFilter" style="width: 140px">
                        <el-option label="全部角色" value="all" />
                        <el-option label="超级管理员" value="super_admin" />
                        <el-option label="内容运营" value="editor" />
                        <el-option label="只读访客" value="guest" />
                    </el-select>

                    <el-select v-model="statusFilter" style="width: 130px">
                        <el-option label="全部状态" value="all" />
                        <el-option label="启用" value="active" />
                        <el-option label="停用" value="disabled" />
                    </el-select>

                    <el-button @click="resetFilters">重置</el-button>
                </div>

                <div class="toolbar-right">
                    <span class="mono total-text">TOTAL {{ total }}</span>
                    <el-button type="primary" :disabled="!superAdmin" @click="openAdd">
                        <el-icon><Plus /></el-icon>
                        新增账号
                    </el-button>
                </div>
            </div>

            <el-table v-loading="loading" :data="rows" row-key="id" style="width: 100%">
                <el-table-column prop="id" label="编号" width="62" align="center" />

                <el-table-column label="账号" min-width="120">
                    <template #default="{ row }">
                        <span class="mono cell-account">{{ row.username }}</span>
                        <el-tag v-if="row.isSelf" size="small" type="success" effect="plain" class="self-tag">当前</el-tag>
                    </template>
                </el-table-column>

                <el-table-column label="显示名称" min-width="120">
                    <template #default="{ row }">{{ row.displayName || row.username }}</template>
                </el-table-column>

                <el-table-column label="角色" width="120" align="center">
                    <template #default="{ row }">
                        <el-tag size="small" effect="plain" :type="roleType(row.role)">{{ roleLabel(row.role) }}</el-tag>
                    </template>
                </el-table-column>

                <el-table-column label="启用" width="80" align="center">
                    <template #default="{ row }">
                        <el-switch v-model="row.status" :disabled="!superAdmin" @change="onStatusChange(row)" />
                    </template>
                </el-table-column>

                <el-table-column label="最近登录" min-width="160">
                    <template #default="{ row }">
                        <span class="mono cell-time">{{ row.lastLoginAt || '—' }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="操作" width="200" align="center" class-name="ops-col">
                    <template #default="{ row }">
                        <el-button link type="primary" size="small" :disabled="!superAdmin"
                            @click="openEdit(row)">编辑</el-button>
                        <el-button link type="primary" size="small" :disabled="!superAdmin"
                            @click="openReset(row)">重置密码</el-button>
                        <el-button link type="danger" size="small" :disabled="!superAdmin"
                            @click="onDelete(row)">删除</el-button>
                    </template>
                </el-table-column>
            </el-table>

            <div v-if="!loading && !rows.length" class="empty-wrap">
                <el-empty description="没有符合条件的管理员" :image-size="72" />
            </div>

            <div class="pager">
                <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total"
                    layout="total, prev, pager, next" @current-change="load" />
            </div>
        </div>

        <!-- 新增 / 编辑弹窗 -->
        <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑账号' : '新增账号'" width="540px"
            :close-on-click-modal="false">
            <el-form ref="formRef" :model="form" :rules="rules" label-width="104px">
                <el-form-item label="账号" prop="username">
                    <el-input v-model.trim="form.username" placeholder="登录用的账号，2~16 位中文/字母/数字/下划线"
                        :disabled="isEdit" maxlength="16" />
                </el-form-item>

                <el-form-item label="显示名称" prop="displayName">
                    <el-input v-model.trim="form.displayName" placeholder="真实姓名或昵称（最多 20 字）" maxlength="20" />
                </el-form-item>

                <el-form-item v-if="!isEdit" label="初始密码" prop="password">
                    <el-input v-model="form.password" type="password" show-password maxlength="20"
                        placeholder="6~20 位" />
                </el-form-item>

                <el-form-item v-if="!isEdit" label="确认密码" prop="confirmPassword" :rules="[confirmRule]">
                    <el-input v-model="form.confirmPassword" type="password" show-password maxlength="20"
                        placeholder="请再次输入密码" />
                </el-form-item>

                <el-form-item label="角色">
                    <el-select v-model="form.role" style="width: 100%" :disabled="form.isSelf && form.role === 'super_admin'">
                        <el-option v-for="r in roleOptions" :key="r.value" :label="r.label" :value="r.value" />
                    </el-select>
                </el-form-item>

                <el-form-item label="启用">
                    <el-switch v-model="form.status" active-text="启用" inactive-text="停用"
                        :disabled="form.isSelf" />
                </el-form-item>

                <p class="form-hint">
                    {{ isEdit
                        ? '账号创建后不可修改；如需修改密码请使用「重置密码」。不能停用/降级当前登录账号。'
                        : '新增的管理员可立即用于后台登录；超级管理员才能管理管理员账号。' }}
                </p>
            </el-form>

            <template #footer>
                <el-button @click="dialogVisible = false">取消</el-button>
                <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
            </template>
        </el-dialog>

        <!-- 重置密码 -->
        <el-dialog v-model="resetVisible" title="重置密码" width="460px" :close-on-click-modal="false">
            <p class="reset-tip">为管理员「{{ resetRow?.username }}」设置新密码（6~20 位）：</p>
            <el-form ref="resetFormRef" :model="resetForm" :rules="resetRules" label-width="92px">
                <el-form-item label="新密码" prop="password">
                    <el-input v-model="resetForm.password" type="password" show-password maxlength="20"
                        placeholder="请输入新密码" />
                </el-form-item>
                <el-form-item label="确认密码" prop="confirm">
                    <el-input v-model="resetForm.confirm" type="password" show-password maxlength="20"
                        placeholder="请再次输入新密码" />
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="resetVisible = false">取消</el-button>
                <el-button type="primary" :loading="resetSaving" @click="submitReset">确认重置</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<style scoped>
.stat-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
}

.stat-chip {
    display: inline-flex;
    align-items: baseline;
    gap: 8px;
    padding: 6px 12px;
    border: 1px solid var(--el-border-color);
    border-radius: 8px;
    background: var(--el-fill-color-light);
}

.stat-label {
    font-size: 13px;
    color: var(--el-text-color-secondary);
}

.stat-chip strong {
    font-size: 16px;
    color: var(--el-color-primary);
}

.stat-tip {
    font-size: 13px;
    color: var(--el-text-color-secondary);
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

.self-tag {
    margin-left: 6px;
}

.cell-time {
    font-size: 13.5px;
    color: var(--el-text-color-secondary);
}

.empty-wrap {
    padding: 18px 0 4px;
}

.form-hint {
    margin: 4px 0 0;
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
}

.reset-tip {
    margin: 0 0 14px;
    font-size: 14px;
    color: var(--el-text-color-regular);
}
</style>
