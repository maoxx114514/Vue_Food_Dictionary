<!-- [文件说明] 数据概览里的“口味分布”柱状图：每个口味一根柱子，数量越多柱子越高。 -->

<template>
    <ChartCard title="口味分布" subtitle="FLAVOR RANKING">
        <div v-if="props.flavors.length" class="bar-chart">
            <div v-for="item in props.flavors" :key="item.id || item.name" class="bar-item">
                <div class="bar-track">
                    <span class="bar-number">{{ item.count }}</span>
                    <div class="bar-fill" :style="{ height: barHeight(item.count) }"></div>
                </div>
                <span class="bar-label">{{ item.name }}</span>
            </div>
        </div>
        <el-empty v-else description="暂无口味数据" :image-size="60" />
    </ChartCard>
</template>

<script setup>
import { computed } from 'vue'
import ChartCard from '../common/Chart_Card.vue'

const props = defineProps({
    // 每一种口味以及它对应的菜品数量
    flavors: { type: Array, default: () => [] }
})

// 先找出数量最多的口味。柱子高度要用它当最大值来计算比例。
const maxFlavorCount = computed(() => {
    // 默认是 1，这样后面计算比例时不会除以 0
    let maxCount = 1
    for (const item of props.flavors) {
        const count = Number(item.count) || 0
        if (count > maxCount) maxCount = count
    }
    return maxCount
})

// 把“数量”换成 CSS 可以使用的百分比高度
function barHeight(count) {
    const countNumber = Number(count) || 0
    const percent = Math.round((countNumber / maxFlavorCount.value) * 100)
    return `${percent}%`
}
</script>

<style scoped>
/* 柱状图 */
.bar-chart {
    display: flex;
    align-items: flex-end;
    justify-content: space-around;
    gap: 12px;
    height: 240px;
    padding: 0 4px;
}

.bar-item {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-width: 0;
}

.bar-track {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    width: 100%;
    height: 190px;
    padding: 0 3px;
    border-radius: 8px;
    background: repeating-linear-gradient(to top,
            rgba(47, 127, 255, .07) 0 1px,
            transparent 1px 38px);
}

.bar-number {
    margin-bottom: 4px;
    font-size: 12px;
    font-weight: 700;
    color: var(--arc-blue-deep);
}

.bar-fill {
    width: min(44px, 70%);
    background: linear-gradient(180deg, var(--arc-sky), var(--arc-blue));
    border-radius: 6px 6px 0 0;
    box-shadow: 3px 3px 0 rgba(25, 83, 145, .14);
    transition: height .3s ease, filter .2s ease;
}

.bar-item:hover .bar-fill {
    filter: brightness(1.06) saturate(1.08);
}

.bar-label {
    font-size: 13px;
    font-weight: 600;
    color: #365F8B;
    white-space: nowrap;
}
</style>
