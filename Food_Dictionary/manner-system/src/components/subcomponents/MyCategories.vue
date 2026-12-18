<script setup>
/* ===================================================================
   MyCategories.vue —— 分类管理（增 / 删 / 改 / 查）
   数据来自 mock 的 categories；菜品数量按菜品数据的 cats 字段统计
   =================================================================== */
import { ref, reactive, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { categories, dishes } from '../../mock/data.js'

const rows = ref(categories.map((c) => ({ ...c })))

// 该分类下有多少道菜（静态统计；以后接数据库可以改成后端返回 count）
const dishCount = (name) => dishes.filter((d) => d.cats.includes(name)).length

/* -------------------- 新增 / 编辑弹窗 -------------------- */
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()
const form = reactive({ id: null, name: '', sort: 1, desc: '' })

const rules = {
    name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
}

function openAdd() {
    isEdit.value = false
    Object.assign(form, { id: null, name: '', sort: rows.value.length + 1, desc: '' })
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row) {
    isEdit.value = true
    Object.assign(form, { ...row })
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

async function submit() {
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    // 分类名不能重复
    const duplicate = rows.value.some((r) => r.name === form.name && r.id !== form.id)
    if (duplicate) {
        ElMessage.warning(`分类「${form.name}」已存在`)
        return
    }

    if (isEdit.value) {
        const index = rows.value.findIndex((r) => r.id === form.id)
        if (index > -1) rows.value[index] = { ...form }
        ElMessage.success(`已更新分类「${form.name}」`)
    } else {
        const maxId = rows.value.reduce((max, r) => Math.max(max, r.id), 0)
        rows.value.push({ ...form, id: maxId + 1 })
        ElMessage.success(`已新增分类「${form.name}」`)
    }

    dialogVisible.value = false
}

/* -------------------- 删除 -------------------- */
function onDelete(row) {
    const count = dishCount(row.name)
    const message = count > 0
        ? `分类「${row.name}」下有 ${count} 道菜，删除后这些菜将失去该分类，确定删除吗？`
        : `确定删除分类「${row.name}」吗？`

    ElMessageBox.confirm(message, '删除确认', {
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
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">分类管理</h2>
                <div class="page-sub">CATEGORY MANAGEMENT · STATIC DATA</div>
            </div>
            <div class="page-actions">
                <el-tag effect="plain" class="mono">DATA SOURCE: MOCK</el-tag>
            </div>
        </div>

        <div class="panel">
            <div class="toolbar">
                <div class="toolbar-left">
                    <span class="mono total-text">TOTAL {{ rows.length }} CATEGORIES</span>
                </div>
                <div class="toolbar-right">
                    <el-button type="primary" @click="openAdd">
                        <el-icon><Plus /></el-icon>
                        新增分类
                    </el-button>
                </div>
            </div>

            <el-table :data="rows" row-key="id" style="width: 100%">
                <el-table-column prop="id" label="编号" width="70" align="center" />

                <el-table-column label="分类名称" min-width="130">
                    <template #default="{ row }">
                        <span class="cell-name">{{ row.name }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="排序" width="80" align="center">
                    <template #default="{ row }">
                        <span class="mono">{{ row.sort }}</span>
                    </template>
                </el-table-column>

                <el-table-column prop="desc" label="描述" min-width="220" />

                <el-table-column label="菜品数量" width="110" align="center">
                    <template #default="{ row }">
                        <el-tag size="small" effect="plain" :type="dishCount(row.name) > 0 ? 'primary' : 'info'">
                            {{ dishCount(row.name) }} 道
                        </el-tag>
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

        <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑分类' : '新增分类'" width="540px"
            :close-on-click-modal="false">
            <el-form ref="formRef" :model="form" :rules="rules" label-width="104px">
                <el-form-item label="分类名称" prop="name">
                    <el-input v-model.trim="form.name" placeholder="例如：减脂" />
                </el-form-item>

                <el-form-item label="排序">
                    <el-input-number v-model="form.sort" :min="1" :max="999" />
                </el-form-item>

                <el-form-item label="描述">
                    <el-input v-model.trim="form.desc" type="textarea" :rows="3" placeholder="这个分类的简短说明" />
                </el-form-item>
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

.cell-name {
    font-weight: 500;
    color: var(--el-text-color-primary);
}
</style>
