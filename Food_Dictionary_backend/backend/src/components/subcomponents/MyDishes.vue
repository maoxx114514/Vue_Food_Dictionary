<script setup>
/* ===================================================================
   MyDishes.vue —— 菜品管理（增 / 删 / 改 / 查）
   数据来自 ../../mock/data.js 的 dishes，这里复制一份到本地响应式数组，
   所有新增 / 编辑 / 删除只改内存里的数组，刷新页面就还原。
   以后接数据库时：在对应位置把数组操作换成 axios 请求，
   成功后重新拉取列表即可。
   =================================================================== */
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { dishes, categories } from '../../mock/data.js'

const categoryNames = categories.map((c) => c.name)

/* 复制一份数据到本地，避免直接改 mock 原始数组 */
const rows = ref(dishes.map((d) => ({ ...d, cats: [...d.cats], tags: [...d.tags] })))

/* -------------------- 查询条件 + 分页 -------------------- */
const keyword = ref('')
const filterCat = ref('')
const page = ref(1)
const pageSize = 8

const filtered = computed(() =>
    rows.value.filter((r) => {
        const okKeyword = !keyword.value || r.name.includes(keyword.value.trim())
        const okCat = !filterCat.value || r.cats.includes(filterCat.value)
        return okKeyword && okCat
    })
)

// 条件变了就回到第一页
watch([keyword, filterCat], () => {
    page.value = 1
})

const pageList = computed(() => {
    const start = (page.value - 1) * pageSize
    return filtered.value.slice(start, start + pageSize)
})

function resetFilter() {
    keyword.value = ''
    filterCat.value = ''
}

/* 表单里“标签”的可选项：从现有菜品里收集，也允许手动输入新标签 */
const tagOptions = computed(() => Array.from(new Set(rows.value.flatMap((r) => r.tags))))

/* -------------------- 新增 / 编辑弹窗 -------------------- */
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()

const emptyForm = () => ({
    id: null,
    name: '',
    cats: [],
    tags: [],
    badge: '',
    kcal: 200,
    time: '',
    emoji: '🍽️',
    image: '',
    status: true
})

const form = reactive(emptyForm())

const rules = {
    name: [{ required: true, message: '请输入菜品名称', trigger: 'blur' }],
    cats: [{ required: true, type: 'array', message: '至少选择一个分类', trigger: 'change' }]
}

function openAdd() {
    isEdit.value = false
    Object.assign(form, emptyForm())
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row) {
    isEdit.value = true
    Object.assign(form, { ...row, cats: [...row.cats], tags: [...row.tags] })
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

async function submit() {
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    if (isEdit.value) {
        const index = rows.value.findIndex((r) => r.id === form.id)
        if (index > -1) {
            rows.value[index] = { ...form, cats: [...form.cats], tags: [...form.tags] }
        }
        ElMessage.success(`已更新「${form.name}」`)
    } else {
        const maxId = rows.value.reduce((max, r) => Math.max(max, r.id), 0)
        rows.value.unshift({ ...form, id: maxId + 1, cats: [...form.cats], tags: [...form.tags] })
        // 新增后回到第一页并清空筛选，保证能看到新加的菜
        resetFilter()
        page.value = 1
        ElMessage.success(`已新增「${form.name}」`)
    }

    dialogVisible.value = false
}

/* -------------------- 删除 / 上下架 -------------------- */
function onDelete(row) {
    ElMessageBox.confirm(`确定删除菜品「${row.name}」吗？删除后无法恢复。`, '删除确认', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消'
    })
        .then(() => {
            rows.value = rows.value.filter((r) => r.id !== row.id)
            // 当前页被删空了就退回上一页
            if (pageList.value.length === 0 && page.value > 1) page.value -= 1
            ElMessage.success('已删除')
        })
        .catch(() => { }) // 点了取消，什么都不做
}

function onStatusChange(row) {
    ElMessage.success(`「${row.name}」已${row.status ? '上架' : '下架'}`)
}
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">菜品管理</h2>
                <div class="page-sub">DISH MANAGEMENT · STATIC DATA</div>
            </div>
            <div class="page-actions">
                <el-tag effect="plain" class="mono">DATA SOURCE: MOCK</el-tag>
            </div>
        </div>

        <div class="panel">
            <!-- 工具栏：左边筛选，右边新增 -->
            <div class="toolbar">
                <div class="toolbar-left">
                    <el-input v-model="keyword" placeholder="搜索菜品名称" clearable style="width: 220px">
                        <template #prefix>
                            <el-icon><Search /></el-icon>
                        </template>
                    </el-input>

                    <el-select v-model="filterCat" placeholder="按分类筛选" clearable style="width: 150px">
                        <el-option v-for="name in categoryNames" :key="name" :label="name" :value="name" />
                    </el-select>

                    <el-button @click="resetFilter">重置</el-button>
                </div>

                <div class="toolbar-right">
                    <span class="mono total-text">TOTAL {{ filtered.length }} / {{ rows.length }}</span>
                    <el-button type="primary" @click="openAdd">
                        <el-icon><Plus /></el-icon>
                        新增菜品
                    </el-button>
                </div>
            </div>

            <!-- 菜品表格 -->
            <el-table :data="pageList" row-key="id" style="width: 100%">
                <el-table-column prop="id" label="编号" width="62" align="center" />

                <el-table-column label="菜品" min-width="168">
                    <template #default="{ row }">
                        <span class="cell-emoji">{{ row.emoji }}</span>
                        <span class="cell-name">{{ row.name }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="分类" min-width="140">
                    <template #default="{ row }">
                        <div class="tag-list">
                            <el-tag v-for="c in row.cats" :key="c" size="small" effect="plain">{{ c }}</el-tag>
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="标签" min-width="140">
                    <template #default="{ row }">
                        <div class="tag-list">
                            <el-tag v-for="t in row.tags" :key="t" size="small" type="info" effect="plain">{{ t }}</el-tag>
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="热量" width="72" align="right">
                    <template #default="{ row }">
                        <span class="mono">{{ row.kcal }}</span>
                    </template>
                </el-table-column>

                <el-table-column prop="time" label="耗时" width="88" />

                <el-table-column label="角标" width="80" align="center">
                    <template #default="{ row }">
                        <el-tag size="small" type="warning" effect="plain">{{ row.badge }}</el-tag>
                    </template>
                </el-table-column>

                <el-table-column label="上架" width="76" align="center">
                    <template #default="{ row }">
                        <el-switch v-model="row.status" @change="onStatusChange(row)" />
                    </template>
                </el-table-column>

                <el-table-column label="操作" width="104" align="center">
                    <template #default="{ row }">
                        <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
                        <el-button link type="danger" @click="onDelete(row)">删除</el-button>
                    </template>
                </el-table-column>
            </el-table>

            <div class="pager">
                <el-pagination v-model:current-page="page" :page-size="pageSize" :total="filtered.length"
                    layout="total, prev, pager, next" />
            </div>
        </div>

        <!-- 新增 / 编辑弹窗 -->
        <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑菜品' : '新增菜品'" width="660px"
            :close-on-click-modal="false">
            <el-form ref="formRef" :model="form" :rules="rules" label-width="112px">
                <el-form-item label="菜名" prop="name">
                    <el-input v-model.trim="form.name" placeholder="例如：香煎鸡胸杂粮碗" />
                </el-form-item>

                <el-form-item label="分类" prop="cats">
                    <el-select v-model="form.cats" multiple placeholder="可多选" style="width: 100%">
                        <el-option v-for="name in categoryNames" :key="name" :label="name" :value="name" />
                    </el-select>
                </el-form-item>

                <el-form-item label="标签">
                    <el-select v-model="form.tags" multiple filterable allow-create default-first-option
                        placeholder="输入后回车可新建标签" style="width: 100%">
                        <el-option v-for="t in tagOptions" :key="t" :label="t" :value="t" />
                    </el-select>
                </el-form-item>

                <el-row :gutter="12">
                    <el-col :span="12">
                        <el-form-item label="热量(kcal)">
                            <el-input-number v-model="form.kcal" :min="0" :max="2000" :step="10"
                                style="width: 100%" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="耗时">
                            <el-input v-model.trim="form.time" placeholder="如：约30分钟" />
                        </el-form-item>
                    </el-col>
                </el-row>

                <el-row :gutter="12">
                    <el-col :span="12">
                        <el-form-item label="角标">
                            <el-input v-model.trim="form.badge" placeholder="如：10分钟 / 早餐" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="图标">
                            <el-input v-model.trim="form.emoji" maxlength="4" placeholder="🍗" />
                        </el-form-item>
                    </el-col>
                </el-row>

                <el-form-item label="图片地址">
                    <el-input v-model.trim="form.image" placeholder="留空则前台显示 emoji 占位，以后可填图片 URL" />
                </el-form-item>

                <el-form-item label="上架状态">
                    <el-switch v-model="form.status" active-text="上架" inactive-text="下架" />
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

.cell-emoji {
    margin-right: 6px;
}

.cell-name {
    font-weight: 500;
    color: var(--el-text-color-primary);
}

.tag-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}
</style>
