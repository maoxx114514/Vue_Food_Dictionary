<!-- [文件说明] 首页口味切换：单选分段器 -->

<template>
    <div class="tabs">
        <span class="tabs-kicker">FLAVOR</span>
        <el-segmented v-model="current" :options="flavors" class="tabs-segmented" />
        <span class="tabs-count"><b>{{ count }}</b> DISHES</span>
    </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    // 当前选中的口味
    modelValue: { type: String, default: '' },
    // 可选口味列表
    flavors: { type: Array, default: () => [] },
    // 当前口味下的菜品数量
    count: { type: Number, default: 0 }
})

const emit = defineEmits(['update:modelValue'])

// 把父组件的 v-model 转成 el-segmented 可直接绑定的值
const current = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value)
})
</script>

<style scoped>
.tabs {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    padding-bottom: 20px;
}

.tabs-kicker {
    flex: none;
    display: inline-flex;
    align-items: center;
    padding: 7px 12px;
    border-radius: 4px;
    background: var(--arc-ink);
    color: #fff;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 1.5px;
    line-height: 1.3;
    transform: skewX(-7deg);
    box-shadow: 3px 3px 0 var(--arc-yellow);
}

.tabs-segmented {
    --el-segmented-bg-color: transparent;
    --el-segmented-padding: 0;
    --el-segmented-color: #2D5D90;
    --el-segmented-item-selected-bg-color: #2F7FFF;
    --el-segmented-item-selected-color: #FFFFFF;
    --el-segmented-item-hover-bg-color: #E3F6FF;
    --el-segmented-item-hover-color: #14365F;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    font-size: 15px;
    font-weight: 600;
}

.tabs-segmented :deep(.el-segmented__item) {
    padding: 8px 19px;
}

.tabs-segmented :deep(.el-segmented__item-selected) {
    border-radius: 8px;
    box-shadow: 3px 3px 0 rgba(17, 59, 112, .20);
}

.tabs-count {
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    margin-left: auto;
    padding: 4px 10px;
    border: 1px solid var(--arc-line);
    border-radius: 4px;
    background: rgba(255, 253, 247, .7);
    color: #7C9DBE;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.2px;
    line-height: 1.3;
    transform: skewX(-7deg);
}

.tabs-count b {
    color: var(--arc-blue-deep);
    font-size: 15px;
    letter-spacing: 0;
    line-height: 1;
}

@media (max-width: 520px) {
    .tabs {
        overflow-x: auto;
        scrollbar-width: none;
    }

    .tabs-segmented {
        flex: 0 0 auto;
        font-size: 14px;
    }

    .tabs-segmented :deep(.el-segmented__item) {
        padding: 8px 10px;
        font-size: 14px;
    }

    .tabs-count {
        display: none;
    }
}

@media (max-width: 340px) {
    .tabs-segmented {
        font-size: 13px;
    }

    .tabs-segmented :deep(.el-segmented__item) {
        padding: 8px 6px;
        font-size: 13px;
    }
}
</style>
