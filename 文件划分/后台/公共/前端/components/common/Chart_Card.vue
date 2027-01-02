<!-- [文件说明] 后台图表卡片的公共外壳：统一卡片边框、中文标题和右侧英文小字。 -->

<template>
    <el-card shadow="never">
        <template #header>
            <div class="chart-head">
                <span>{{ title }}</span>
                <small>{{ subtitle }}</small>
            </div>
        </template>

        <!-- 具体画什么图表，由使用这个组件的页面放进来 -->
        <slot />
    </el-card>
</template>

<script setup>
defineProps({
    // 图表的中文标题，例如“口味分布”
    title: { type: String, required: true },
    // 标题右侧的英文装饰字，例如“FLAVOR RANKING”
    subtitle: { type: String, default: '' }
})
</script>

<style scoped>
.chart-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
}

.chart-head small {
    color: var(--arc-blue);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.4px;
}
</style>
