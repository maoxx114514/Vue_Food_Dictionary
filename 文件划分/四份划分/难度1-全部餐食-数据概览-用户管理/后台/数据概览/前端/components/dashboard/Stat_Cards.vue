<!-- [文件说明] 数据概览顶部的五张统计卡片，只负责把统计数字显示出来。 -->

<template>
    <div class="stat-grid">
        <el-card v-for="(card, index) in cards" :key="card.label" class="stat-card" shadow="never">
            <div class="stat-top">
                <div class="stat-label">{{ card.label }}</div>
                <!-- 卡片序号从 01 开始，padStart 会在数字不足两位时补 0 -->
                <span class="stat-index">{{ String(index + 1).padStart(2, '0') }}</span>
            </div>
            <div class="stat-value">{{ card.value }}</div>
        </el-card>
    </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    // 后端返回的统计信息，里面包含菜品、口味、场景和用户数量
    stats: { type: Object, default: () => ({}) }
})

// 把后端字段整理成页面上要显示的五张卡片
const cards = computed(() => [
    { label: '菜品总数', value: props.stats.dishTotal || 0 },
    { label: '已上架菜品', value: props.stats.onShelfCount || 0 },
    { label: '口味数量', value: props.stats.flavorCount || 0 },
    { label: '场景数量', value: props.stats.sceneCount || 0 },
    { label: '用户数量', value: props.stats.appUserCount || 0 }
])
</script>

<style scoped>
.stat-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 16px;
}

.stat-card :deep(.el-card__body) {
    padding: 20px;
}

.stat-card {
    --stat-color: var(--arc-blue);
    --stat-soft: #E3F4FF;
    overflow: hidden;
    border-radius: 12px;
}

.stat-card::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    z-index: 3;
    height: 5px;
    background: linear-gradient(90deg, var(--stat-color), var(--arc-sky));
}

.stat-card:nth-child(2) {
    --stat-color: #18A8C9;
    --stat-soft: #D9F8FF;
}

.stat-card:nth-child(3) {
    --stat-color: #D99A1E;
    --stat-soft: #FFF3BF;
}

.stat-card:nth-child(4) {
    --stat-color: #4A9F84;
    --stat-soft: #DCF7EE;
}

.stat-card:nth-child(5) {
    --stat-color: #526F99;
    --stat-soft: #E6EEF9;
}

.stat-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
}

.stat-value {
    margin-top: 8px;
    color: var(--stat-color);
    font-size: 34px;
    font-weight: 800;
    line-height: 1.1;
    text-shadow: 2px 2px 0 rgba(82, 202, 255, .24);
}

.stat-label {
    color: #2D5D90;
    font-size: 13.5px;
    font-weight: 600;
}

.stat-index {
    color: #9AB7D4;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1px;
}
</style>
