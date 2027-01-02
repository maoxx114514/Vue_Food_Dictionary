<!-- [文件说明] 标签管理页：切换口味和场景标签，支持搜索、新增、编辑和删除。 -->

<template>
    <div class="page">
        <h2 class="page-title">标签管理</h2>

        <div class="panel">
            <el-tabs v-model="dim">
                <el-tab-pane v-for="item in dims" :key="item.key" :label="item.label" :name="item.key" />
            </el-tabs>

            <div class="toolbar">
                <el-input v-model="keyword" placeholder="搜索名称" clearable style="width: 220px" />
                <span class="spacer" />
                <el-button type="primary" @click="add">新增{{ dimLabel }}</el-button>
            </div>

            <el-table :data="rows" v-loading="loading" border>
                <el-table-column prop="name" label="名称" min-width="120" />
                <el-table-column prop="description" label="说明" min-width="200" show-overflow-tooltip />
                <el-table-column prop="sort" label="排序" width="80" />
                <el-table-column label="操作" width="130">
                    <template #default="{ row }">
                        <el-button link type="primary" @click="edit(row)">编辑</el-button>
                        <el-button link type="danger" @click="remove(row)">删除</el-button>
                    </template>
                </el-table-column>
            </el-table>
        </div>

        <!-- 新增/编辑弹窗放在子组件里，保存和取消由本页面处理 -->
        <TagForm v-model:visible="dialogVisible" :form="form" :dimension-label="dimLabel"
            @save="save" />
    </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createTag, deleteTag, getTags, updateTag } from '../../api/index.js'
import TagForm from './Tag_Form.vue'

// 当前选中的标签分类：flavors 是口味，scenes 是场景
const dim = ref('flavors')
const keyword = ref('')
const loading = ref(false)
const rows = ref([])

// 新增/编辑标签的弹窗和表单
const dialogVisible = ref(false)
const form = ref({ id: null, name: '', description: '', sort: 0 })

// 后端仍然把这两个分类叫字典维度
const dims = [
    { key: 'flavors', label: '口味' },
    { key: 'scenes', label: '场景' }
]

// 当前分类的中文名，例如“口味”，用于按钮和弹窗标题
const dimLabel = computed(() => dims.find((item) => item.key === dim.value)?.label || '')

// 按当前分类和搜索文字加载标签
async function load() {
    loading.value = true
    try {
        const data = await getTags({
            dimension: dim.value,
            keyword: keyword.value.trim() || undefined
        })
        rows.value = data.items || []
    } catch (err) {
        ElMessage.error(err?.message || '标签加载失败')
    } finally {
        loading.value = false
    }
}

// 打开“新增标签”弹窗，排序值默认放在当前列表最后
function add() {
    form.value = {
        id: null,
        name: '',
        description: '',
        sort: rows.value.length + 1
    }
    dialogVisible.value = true
}

// 打开“编辑标签”弹窗，把当前行的内容放进表单
function edit(row) {
    form.value = {
        id: row.id,
        name: row.name,
        description: row.description || row.desc || '',
        sort: row.sort || 0
    }
    dialogVisible.value = true
}

// 检查名称，然后调用新增或修改接口
async function save() {
    if (!form.value.name.trim()) {
        ElMessage.warning('请填写名称')
        return
    }

    const payload = {
        dimension: dim.value,
        name: form.value.name.trim(),
        description: form.value.description.trim(),
        sort: Number(form.value.sort) || 0
    }

    try {
        if (form.value.id) {
            await updateTag(form.value.id, payload)
        } else {
            await createTag(payload)
        }
        ElMessage.success('已保存')
        dialogVisible.value = false
        load()
    } catch (err) {
        ElMessage.error(err?.message || '保存失败')
    }
}

// 确认后删除标签
async function remove(row) {
    try {
        await ElMessageBox.confirm(`确定删除「${row.name}」吗？`, '删除标签', { type: 'warning' })
        await deleteTag(row.id)
        ElMessage.success('已删除')
        load()
    } catch (err) {
        if (err === 'cancel' || err === 'close') return
        ElMessage.error(err?.message || '删除失败')
    }
}

// 切换分类、修改搜索文字时重新加载；进入页面时加载默认分类
watch([dim, keyword], load)
onMounted(load)
</script>
