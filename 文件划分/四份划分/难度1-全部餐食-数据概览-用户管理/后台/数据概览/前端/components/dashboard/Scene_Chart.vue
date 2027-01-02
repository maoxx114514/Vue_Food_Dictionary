<!-- [文件说明] 数据概览里的“场景分布”卡片：计算每段圆环，显示图例，并在悬停时显示详情。 -->

<template>
    <ChartCard title="场景分布" subtitle="SCENE SHARE">
        <div v-if="sceneTotal" class="pie-layout">
            <div class="pie-wrap">
                <SvgScenePie :radius="RADIUS" :segments="pieSegments" :active-index="activeIndex"
                    @hover="activeIndex = $event" />

                <!-- 圆环中间的说明：悬停时显示当前场景，否则显示场景总数 -->
                <div class="pie-center">
                    <template v-if="activeScene">
                        <div class="center-name">{{ activeScene.name }}</div>
                        <div class="center-count">{{ activeScene.count }}</div>
                        <div class="center-percent">{{ percentOf(activeScene.count) }}%</div>
                    </template>
                    <template v-else>
                        <div class="center-label">场景总数</div>
                        <div class="center-total">{{ sceneTotal }}</div>
                    </template>
                </div>
            </div>

            <!-- 图例：鼠标停在某一项上，圆环里对应的那一块就会突出显示 -->
            <div class="legend">
                <div v-for="(item, index) in props.scenes" :key="item.id || item.name" class="legend-item"
                    :class="{ active: activeIndex === index }"
                    @mouseenter="activeIndex = index" @mouseleave="activeIndex = null">
                    <span class="legend-dot" :style="{ background: COLORS[index % COLORS.length] }"></span>
                    <span>{{ item.name }}</span>
                </div>
            </div>
        </div>
        <el-empty v-else description="暂无场景数据" :image-size="60" />
    </ChartCard>
</template>

<script setup>
import { computed, ref } from 'vue'
import ChartCard from '../common/Chart_Card.vue'
import SvgScenePie from './Svg_ScenePie.vue'

// 每个场景使用的颜色，按顺序循环使用
const COLORS = ['#2F7FFF', '#44D9FF', '#FFE066', '#14365F', '#FFB65C', '#7BDC8F', '#A78BFA', '#FF8FA3']
// 圆环半径、圆环总长度，以及每段之间留出的白色空隙
const RADIUS = 70
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const GAP = 3

const props = defineProps({
    // 每个场景以及它出现的次数
    scenes: { type: Array, default: () => [] }
})

// 鼠标当前停在哪个场景上；null 表示没有悬停
const activeIndex = ref(null)

// 所有场景出现的总次数，用来计算每一段占多少
const sceneTotal = computed(() => {
    let total = 0
    for (const item of props.scenes) {
        total += Number(item.count) || 0
    }
    return total
})

// 把每个场景转成一段圆弧，记录颜色、长度和起点
const pieSegments = computed(() => {
    const total = sceneTotal.value
    // SVG 圆默认从 3 点钟方向开始画；每段都从上一段结束的位置继续
    let startOffset = 0
    const segments = []

    for (let index = 0; index < props.scenes.length; index += 1) {
        const item = props.scenes[index]
        const count = Number(item.count) || 0

        // 这一段在整圈圆周里占多长
        const fullLength = total > 0 ? (count / total) * CIRCUMFERENCE : 0
        // 每段之间留一点空隙；数量为 0 的段不画
        const visibleLength = Math.max(fullLength - GAP, 0)

        segments.push({
            name: item.name,
            count,
            index,
            color: COLORS[index % COLORS.length],
            percent: total > 0 ? Math.round((count / total) * 100) : 0,
            dasharray: `${visibleLength} ${CIRCUMFERENCE - visibleLength}`,
            dashoffset: -startOffset
        })

        // 下一段从当前位置继续往后排
        startOffset += fullLength
    }

    return segments
})

// 当前悬停的场景；没有悬停时返回 null
const activeScene = computed(() => {
    if (activeIndex.value === null) return null
    return props.scenes[activeIndex.value] || null
})

// 计算某个场景占总数的百分比，显示在圆环中间
function percentOf(count) {
    if (!sceneTotal.value) return 0
    return Math.round((Number(count) || 0) / sceneTotal.value * 100)
}
</script>

<style scoped>
/* 扇形图 */
.pie-layout {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 24px;
    min-height: 240px;
}

.pie-wrap {
    position: relative;
    flex: none;
    width: 200px;
    height: 200px;
}

.pie-center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    text-align: center;
}

.center-label,
.center-name {
    font-size: 13px;
    font-weight: 600;
    color: var(--arc-muted);
}

.center-total,
.center-count {
    margin-top: 2px;
    font-size: 30px;
    font-weight: 800;
    color: var(--arc-ink);
    line-height: 1.2;
}

.center-percent {
    margin-top: 2px;
    font-size: 13px;
    font-weight: 700;
    color: var(--arc-blue);
}

/* 图例 */
.legend {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 6px;
    min-width: 90px;
}

.legend-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 2px 4px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 600;
    color: #365F8B;
    cursor: default;
    transition: background .15s ease;
}

.legend-item.active {
    background: #EAF8FF;
}

.legend-dot {
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
}
</style>
