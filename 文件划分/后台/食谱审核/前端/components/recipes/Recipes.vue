<!-- [文件说明] 食谱审核页：加载用户提交的食谱，处理搜索、分页、查看详情、通过、驳回和删除。 -->

<template>
    <div class="page">
        <h2 class="page-title">食谱审核</h2>

        <div class="panel">
            <div class="toolbar">
                <el-input v-model="keyword" placeholder="搜索食谱名称 / 提交人" clearable style="width: 240px"
                    @keyup.enter="search" />
                <el-select v-model="status" style="width: 140px" @change="search">
                    <el-option label="全部状态" value="all" />
                    <el-option label="待审核" value="pending" />
                    <el-option label="已通过" value="approved" />
                    <el-option label="已驳回" value="rejected" />
                </el-select>
                <el-button @click="search">搜索</el-button>
            </div>

            <!-- 食谱表格放在子组件里，按钮事件交回本页面处理 -->
            <RecipeTable :rows="rows" :loading="loading"
                @view="open" @approve="approve" @reject="reject"
                @remove="remove" />

            <div class="pager">
                <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total"
                    layout="total, prev, pager, next" @current-change="load" />
            </div>
        </div>

        <!-- 详情和审核按钮都放在子组件里，请求由本页面发起 -->
        <RecipeDetail v-model:visible="detailVisible" :recipe="selectedRecipe"
            @approve="approve" @reject="reject" @remove="remove" />
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
    approveRecipe,
    deleteRecipe,
    getRecipe,
    getRecipes,
    rejectRecipe
} from '../../api/index.js'
import RecipeDetail from './Recipe_Detail.vue'
import RecipeTable from './Recipe_Table.vue'

// 列表数据、总条数、页码和每页条数
const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 8

// 搜索文字和状态筛选；all 表示全部状态
const keyword = ref('')
const status = ref('all')
const loading = ref(false)

// 详情弹窗是否显示，以及当前选中的食谱
const detailVisible = ref(false)
const selectedRecipe = ref(null)

// 按当前搜索文字、状态和页码加载食谱列表
async function load() {
    loading.value = true
    try {
        const data = await getRecipes({
            status: status.value === 'all' ? undefined : status.value,
            keyword: keyword.value.trim() || undefined,
            page: page.value,
            pageSize
        })
        rows.value = data.items || []
        total.value = data.total || 0
    } catch (err) {
        ElMessage.error(err?.message || '食谱加载失败')
    } finally {
        loading.value = false
    }
}

// 搜索或切换状态时回到第一页，再重新加载
function search() {
    page.value = 1
    load()
}

// 打开详情弹窗，并重新请求一次详情，保证看到的是最新数据
async function open(row) {
    selectedRecipe.value = row
    detailVisible.value = true
    try {
        selectedRecipe.value = await getRecipe(row.id)
    } catch (err) {
        ElMessage.error(err?.message || '详情加载失败')
    }
}

// 通过审核：后端会生成菜品并自动上架
async function approve(row) {
    try {
        await ElMessageBox.confirm(
            `确定通过食谱「${row.name}」吗？通过后会生成并上架菜品。`,
            '通过审核',
            { type: 'warning' }
        )
        await approveRecipe(row.id)
        ElMessage.success('已通过审核')
        detailVisible.value = false
        load()
    } catch (err) {
        if (err === 'cancel' || err === 'close') return
        ElMessage.error(err?.message || '操作失败')
    }
}

// 驳回：确认后直接驳回，不再要求填写原因
async function reject(row) {
    try {
        await ElMessageBox.confirm(`确定驳回食谱「${row.name}」吗？`, '驳回食谱', { type: 'warning' })
        await rejectRecipe(row.id)
        ElMessage.success('已驳回')
        detailVisible.value = false
        load()
    } catch (err) {
        if (err === 'cancel' || err === 'close') return
        ElMessage.error(err?.message || '驳回失败')
    }
}

// 删除食谱；如果它已经通过了审核，对应菜品也要一起删除
async function remove(row) {
    try {
        await ElMessageBox.confirm(`确定删除食谱「${row.name}」吗？`, '删除食谱', { type: 'warning' })
        await deleteRecipe(row.id)
        ElMessage.success('已删除')
        detailVisible.value = false
        load()
    } catch (err) {
        if (err === 'cancel' || err === 'close') return
        ElMessage.error(err?.message || '删除失败')
    }
}

onMounted(load)
</script>
