<!-- [文件说明] 用户管理页：查看前台注册用户，支持搜索、状态筛选、启用/禁用和删除。 -->

<template>
    <div class="page">
        <h2 class="page-title">用户管理</h2>

        <div class="panel">
            <div class="toolbar">
                <el-input v-model="keyword" placeholder="搜索账号 / 昵称" clearable style="width: 220px" />
                <el-select v-model="status" style="width: 140px">
                    <el-option label="全部状态" value="all" />
                    <el-option label="正常" value="active" />
                    <el-option label="已禁用" value="disabled" />
                </el-select>
                <el-button @click="reset">重置</el-button>
            </div>

            <el-table v-loading="loading" :data="rows" row-key="id">
                <el-table-column prop="id" label="编号" width="70" />
                <el-table-column prop="username" label="账号" min-width="120" />
                <el-table-column label="昵称" min-width="120">
                    <template #default="{ row }">{{ row.nickname || row.username }}</template>
                </el-table-column>
                <el-table-column label="状态" width="90" align="center">
                    <template #default="{ row }">
                        <el-switch v-model="row.status" @change="toggleStatus(row)" />
                    </template>
                </el-table-column>
                <el-table-column label="注册时间" min-width="170">
                    <template #default="{ row }">{{ row.createdAt || '—' }}</template>
                </el-table-column>
                <el-table-column label="操作" width="90">
                    <template #default="{ row }">
                        <el-button link type="danger" @click="remove(row)">删除</el-button>
                    </template>
                </el-table-column>
            </el-table>

            <div class="pager">
                <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total"
                    layout="total, prev, pager, next" @current-change="load" />
            </div>
        </div>
    </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { deleteUser, getUsers, setUserStatus } from '../../api/index.js'

// 当前页的用户、总条数、页码和每页条数
const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 10

// 搜索文字和状态筛选；all 表示全部状态
const loading = ref(false)
const keyword = ref('')
const status = ref('all')

// 按当前搜索文字、状态和页码加载用户
async function load() {
    loading.value = true
    try {
        const data = await getUsers({
            keyword: keyword.value.trim() || undefined,
            status: status.value === 'all' ? undefined : status.value === 'active',
            page: page.value,
            pageSize
        })

        // 后端有的字段叫 enabled，有的叫 status；统一整理成布尔值 status
        rows.value = (data.items || []).map((item) => {
            // 优先使用 enabled；它没有值时，再使用 status
            let enabled = item.status
            if (item.enabled !== null && item.enabled !== undefined) {
                enabled = item.enabled
            }
            return {
                ...item,
                status: Boolean(enabled)
            }
        })
        total.value = Number(data.total || 0)

        // 当前页的数据被删光时，自动回到上一页再加载
        if (page.value > 1 && !rows.value.length && total.value > 0) {
            page.value -= 1
            await load()
        }
    } catch (err) {
        ElMessage.error(err?.message || '用户加载失败')
    } finally {
        loading.value = false
    }
}

// 用户输入搜索文字时，停顿 300 毫秒再请求，避免每打一个字就发一次
let searchTimer = null
watch(keyword, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
        page.value = 1
        load()
    }, 300)
})

// 切换状态筛选时回到第一页，再重新加载
watch(status, () => {
    page.value = 1
    load()
})

// 把搜索文字和状态都恢复成默认值
function reset() {
    keyword.value = ''
    status.value = 'all'
}

// 切换用户启用状态；如果接口失败，就把开关恢复到点击前
async function toggleStatus(row) {
    const nextStatus = Boolean(row.status)
    try {
        const data = await setUserStatus(row.id, nextStatus)
        // 如果后端返回了最终状态，就用后端的值；否则用刚才请求的状态
        let savedStatus = nextStatus
        if (data && data.enabled !== null && data.enabled !== undefined) {
            savedStatus = data.enabled
        }
        row.status = Boolean(savedStatus)
        ElMessage.success(`用户「${row.username}」已${row.status ? '启用' : '禁用'}`)
    } catch (err) {
        row.status = !nextStatus
        ElMessage.error(err?.message || '修改状态失败')
    }
}

// 确认后删除用户
async function remove(row) {
    try {
        await ElMessageBox.confirm(`确定删除用户「${row.username}」吗？`, '删除用户', { type: 'warning' })
        await deleteUser(row.id)
        ElMessage.success('已删除')
        load()
    } catch (err) {
        if (err === 'cancel' || err === 'close') return
        ElMessage.error(err?.message || '删除用户失败')
    }
}

onMounted(load)
</script>
