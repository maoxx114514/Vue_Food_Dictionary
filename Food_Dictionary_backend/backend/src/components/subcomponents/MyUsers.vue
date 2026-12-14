<script setup>
/* ===================================================================
   MyUsers.vue —— 后台账号管理（增 / 删 / 改 / 查）
   数据来自 mock 的 users；密码暂时不在这里维护（登录先写死 admin/123456），
   以后接数据库时再补充账号 / 密码 / 权限字段。
   =================================================================== */
import { ref, reactive, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { users } from '../../mock/data.js'

const rows = ref(users.map((u) => ({ ...u })))

const roleOptions = ['超级管理员', '内容运营', '只读访客']

// 角色对应的标签颜色
const roleType = (role) => {
    const map = { 超级管理员: 'warning', 内容运营: 'primary', 只读访客: 'info' }
    return map[role] || 'info'
}

/* -------------------- 新增 / 编辑弹窗 -------------------- */
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()
const form = reactive({ id: null, username: '', name: '', role: '内容运营', status: true })

const rules = {
    username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
    name: [{ required: true, message: '请输入姓名', trigger: 'blur' }]
}

function openAdd() {
    isEdit.value = false
    Object.assign(form, { id: null, username: '', name: '', role: '内容运营', status: true })
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row) {
    isEdit.value = true
    Object.assign(form, { id: row.id, username: row.username, name: row.name, role: row.role, status: row.status })
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

async function submit() {
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    // 账号不能重复
    const duplicate = rows.value.some((r) => r.username === form.username && r.id !== form.id)
    if (duplicate) {
        ElMessage.warning(`账号「${form.username}」已存在`)
        return
    }

    if (isEdit.value) {
        const index = rows.value.findIndex((r) => r.id === form.id)
        if (index > -1) {
            rows.value[index] = { ...rows.value[index], username: form.username, name: form.name, role: form.role, status: form.status }
        }
        ElMessage.success(`已更新账号「${form.username}」`)
    } else {
        const maxId = rows.value.reduce((max, r) => Math.max(max, r.id), 0)
        rows.value.push({ ...form, id: maxId + 1, lastLogin: '—' })
        ElMessage.success(`已新增账号「${form.username}」`)
    }

    dialogVisible.value = false
}

/* -------------------- 删除 -------------------- */
function onDelete(row) {
    // 内置管理员账号不允许删除，避免把自己锁在外面
    if (row.username === 'admin') {
        ElMessage.warning('内置管理员账号 admin 不可删除')
        return
    }

    ElMessageBox.confirm(`确定删除账号「${row.username}」吗？`, '删除确认', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消'
    })
        .then(() => {
            rows.value = rows.value.filter((r) => r.id !== row.id)
            ElMessage.success('已删除')
        })
        .catch(() => { })
}

/* -------------------- 启用 / 停用 -------------------- */
function onStatusChange(row) {
    ElMessage.success(`账号「${row.username}」已${row.status ? '启用' : '停用'}`)
}
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">用户管理</h2>
                <div class="page-sub">ACCOUNT MANAGEMENT · STATIC DATA</div>
            </div>
            <div class="page-actions">
                <el-tag effect="plain" class="mono">DATA SOURCE: MOCK</el-tag>
            </div>
        </div>

        <div class="panel">
            <div class="toolbar">
                <div class="toolbar-left">
                    <span class="mono total-text">TOTAL {{ rows.length }} ACCOUNTS</span>
                </div>
                <div class="toolbar-right">
                    <el-button type="primary" @click="openAdd">
                        <el-icon><Plus /></el-icon>
                        新增账号
                    </el-button>
                </div>
            </div>

            <el-table :data="rows" row-key="id" style="width: 100%">
                <el-table-column prop="id" label="编号" width="70" align="center" />

                <el-table-column label="账号" min-width="120">
                    <template #default="{ row }">
                        <span class="mono cell-account">{{ row.username }}</span>
                    </template>
                </el-table-column>

                <el-table-column prop="name" label="姓名" min-width="120" />

                <el-table-column label="角色" width="130" align="center">
                    <template #default="{ row }">
                        <el-tag size="small" effect="plain" :type="roleType(row.role)">{{ row.role }}</el-tag>
                    </template>
                </el-table-column>

                <el-table-column label="启用" width="84" align="center">
                    <template #default="{ row }">
                        <el-switch v-model="row.status" @change="onStatusChange(row)" />
                    </template>
                </el-table-column>

                <el-table-column label="最近登录" min-width="170">
                    <template #default="{ row }">
                        <span class="mono cell-time">{{ row.lastLogin }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="操作" width="126" align="center">
                    <template #default="{ row }">
                        <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
                        <el-button link type="danger" size="small" @click="onDelete(row)">删除</el-button>
                    </template>
                </el-table-column>
            </el-table>
        </div>

        <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑账号' : '新增账号'" width="540px"
            :close-on-click-modal="false">
            <el-form ref="formRef" :model="form" :rules="rules" label-width="104px">
                <el-form-item label="账号" prop="username">
                    <el-input v-model.trim="form.username" placeholder="登录用的账号" :disabled="isEdit && form.username === 'admin'" />
                </el-form-item>

                <el-form-item label="姓名" prop="name">
                    <el-input v-model.trim="form.name" placeholder="真实姓名或昵称" />
                </el-form-item>

                <el-form-item label="角色">
                    <el-select v-model="form.role" style="width: 100%">
                        <el-option v-for="r in roleOptions" :key="r" :label="r" :value="r" />
                    </el-select>
                </el-form-item>

                <el-form-item label="启用">
                    <el-switch v-model="form.status" active-text="启用" inactive-text="停用" />
                </el-form-item>

                <p class="form-hint">密码字段等接入数据库后再补充；目前登录仍使用 admin / 123456。</p>
            </el-form>

            <template #footer>
                <el-button @click="dialogVisible = false">取消</el-button>
                <el-button type="primary" @click="submit">保存</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<style scoped>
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

.form-hint {
    margin: 4px 0 0;
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
}
</style>
