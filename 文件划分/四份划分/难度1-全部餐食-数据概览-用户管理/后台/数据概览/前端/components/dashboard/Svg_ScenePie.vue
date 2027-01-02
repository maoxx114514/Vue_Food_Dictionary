<!-- [文件说明] 场景分布的圆环图，只负责画 SVG 并把鼠标悬停事件交给父组件。 -->

<template>
    <svg class="pie-svg" viewBox="0 0 200 200" role="img" aria-label="场景分布扇形图">
        <!-- 淡蓝色的圆环底色 -->
        <circle cx="100" cy="100" :r="radius" class="pie-bg" />

        <!-- 每个场景画一段圆弧；没有悬停或正好悬停这一段时不变淡 -->
        <circle v-for="segment in segments" :key="segment.index" cx="100" cy="100"
            :r="radius" fill="none" :stroke="segment.color" stroke-width="44"
            :stroke-dasharray="segment.dasharray" :stroke-dashoffset="segment.dashoffset"
            class="pie-slice"
            :class="{ dim: activeIndex !== null && activeIndex !== segment.index }"
            @mouseenter="emit('hover', segment.index)" @mouseleave="emit('hover', null)" />
    </svg>
</template>

<script setup>
defineProps({
    // 圆环半径，由父组件按 2 × π × radius 计算总弧长时共用
    radius: { type: Number, default: 70 },
    // 父组件算好的每一段圆弧，包含颜色、长度、偏移和百分比
    segments: { type: Array, default: () => [] },
    // 当前悬停的场景下标；null 表示没有悬停
    activeIndex: { type: Number, default: null }
})

// 鼠标进入某一段时传出它的下标，移出时传出 null
const emit = defineEmits(['hover'])
</script>

<style scoped>
.pie-svg {
    display: block;
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
    filter: drop-shadow(0 6px 12px rgba(47, 127, 255, .14));
}

.pie-bg {
    fill: none;
    stroke: #E5F5FF;
    stroke-width: 44;
}

.pie-slice {
    cursor: pointer;
    transition: opacity .2s ease;
}

.pie-slice.dim {
    opacity: .25;
}
</style>
