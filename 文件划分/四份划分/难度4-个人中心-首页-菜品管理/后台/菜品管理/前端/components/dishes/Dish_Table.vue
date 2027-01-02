<!-- [文件说明] 菜品列表表格：显示图片、名称、口味、场景、热量、耗时、上架开关和操作按钮。 -->

<template>
    <el-table :data="props.rows" v-loading="props.loading" border>
        <el-table-column prop="id" label="编号" width="70" />

        <!-- 图片单独一列 -->
        <el-table-column label="图片" width="90" align="center">
            <template #default="{ row }">
                <img :src="row.imageUrl" class="thumb" alt="菜品图片" />
            </template>
        </el-table-column>

        <!-- 名称单独一列 -->
        <el-table-column prop="name" label="名称" min-width="160" show-overflow-tooltip />

        <el-table-column prop="flavor" label="口味" width="90" />
        <el-table-column label="场景" min-width="140">
            <template #default="{ row }">{{ (row.scenes || []).join('、') }}</template>
        </el-table-column>
        <el-table-column prop="kcal" label="热量" width="80" />
        <el-table-column prop="minutes" label="耗时(分钟)" width="100" />

        <el-table-column label="上架" width="80" align="center">
            <template #default="{ row }">
                <!-- 这里只负责把点击事件交给父组件，真正改状态要等接口成功 -->
                <el-switch :model-value="row.isOnShelf" @change="emit('toggle-status', row)" />
            </template>
        </el-table-column>

        <el-table-column label="操作" width="130" fixed="right">
            <template #default="{ row }">
                <el-button link type="primary" @click="emit('edit', row)">编辑</el-button>
                <el-button link type="danger" @click="emit('remove', row)">删除</el-button>
            </template>
        </el-table-column>
    </el-table>
</template>

<script setup>
const props = defineProps({
    // 当前这一页的菜品
    rows: { type: Array, default: () => [] },
    // true 表示数据正在加载，表格会显示加载遮罩
    loading: { type: Boolean, default: false }
})

// 编辑、删除、切换上架状态都需要页面来处理，所以交给父组件
const emit = defineEmits(['edit', 'remove', 'toggle-status'])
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
