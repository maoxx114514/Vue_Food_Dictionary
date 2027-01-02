<!-- [文件说明] 食谱审核列表：显示图片、名称、提交人、时间、状态，以及查看、通过、驳回、删除按钮。 -->

<template>
    <el-table :data="props.rows" v-loading="props.loading" border>
        <el-table-column prop="id" label="编号" width="70" />

        <el-table-column label="图片" width="90" align="center">
            <template #default="{ row }">
                <img :src="row.imageUrl || row.icon" class="thumb" alt="食谱图片" />
            </template>
        </el-table-column>

        <el-table-column prop="name" label="名称" min-width="160" show-overflow-tooltip />

        <el-table-column label="提交人" min-width="110">
            <template #default="{ row }">
                {{ row.submitterUsername || row.submitterNickname || '—' }}
            </template>
        </el-table-column>

        <el-table-column label="提交时间" min-width="170">
            <template #default="{ row }">{{ row.createdAt || '—' }}</template>
        </el-table-column>

        <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
                <el-tag :type="recipeStatusTag(row.status)">{{ recipeStatusText(row.status) }}</el-tag>
            </template>
        </el-table-column>

        <el-table-column label="操作" width="220" fixed="right">
            <template #default="{ row }">
                <el-button link type="primary" @click="emit('view', row)">查看</el-button>
                <el-button v-if="row.status === 'pending'" link type="success" @click="emit('approve', row)">
                    通过
                </el-button>
                <el-button v-if="row.status === 'pending'" link type="danger" @click="emit('reject', row)">
                    驳回
                </el-button>
                <el-button v-if="row.status !== 'approved'" link type="danger" @click="emit('remove', row)">
                    删除
                </el-button>
            </template>
        </el-table-column>
    </el-table>
</template>

<script setup>
import { recipeStatusTag, recipeStatusText } from '../../utils/index.js'

const props = defineProps({
    // 当前这一页的食谱
    rows: { type: Array, default: () => [] },
    // true 表示正在加载列表
    loading: { type: Boolean, default: false }
})

// 按钮点击后只负责通知父组件，具体请求由 Recipes.vue 完成
const emit = defineEmits(['view', 'approve', 'reject', 'remove'])
</script>

<style scoped>
.thumb {
    display: block;
    width: 56px;
    height: 42px;
    margin: 0 auto;
    object-fit: cover;
    border: 2px solid var(--arc-paper);
    border-radius: 8px;
    background: #EFFAFF;
    box-shadow: 0 0 0 1px var(--arc-line-strong), 3px 3px 0 rgba(25, 83, 145, .10);
}
</style>
