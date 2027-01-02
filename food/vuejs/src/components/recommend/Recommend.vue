<script setup>
// [文件说明] 随机推荐页：先筛选再随机抽取菜品

import { ref, computed, watch, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import DishCard from './subcomponents/DishCard.vue'
import DishTutorial from './subcomponents/DishTutorial.vue'
import { useDishStore } from '../stores/dish.js'
import { useDictionaryStore } from '../stores/dictionary.js'

// 菜品状态实例
const dishStore = useDishStore()
// 字典状态实例
const dictStore = useDictionaryStore()
const { dishes, loading, error } = storeToRefs(dishStore)

// 口味可选项
const flavorOptions = computed(() => dictStore.namesFor('flavors'))

// 推荐模式选项
const modeOptions = [
    { label: '三菜一汤', value: 'combo' },
    { label: '外卖', value: 'takeout' }
]
// 各模式每份需要的菜品数量
const modeCount = { combo: 4, takeout: 2 }

// 推荐模式（三菜一汤/外卖）
const mode = ref('combo')
// 是否忌辣
const avoidSpicy = ref(false)
// 选中的口味偏好
const preferredFlavors = ref([])
// 随机抽取结果
const result = ref(null)
// 抽取失败时的提示
const drawError = ref('')
// 烹饪教学弹窗开关
const tutorialVisible = ref(false)
// 当前查看的菜品
const activeDish = ref(null)

// 监听状态变化并刷新数据
watch([mode, avoidSpicy, preferredFlavors], () => {
    result.value = null
    drawError.value = ''
}, { deep: true })

// 打开烹饪教学弹窗
function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

// 切换口味偏好多选
function toggleFlavor(flavor) {
    const index = preferredFlavors.value.indexOf(flavor)
    if (index > -1) preferredFlavors.value.splice(index, 1)
    else preferredFlavors.value.push(flavor)
}

// 筛选候选菜品并从中随机抽取
function draw() {
    drawError.value = ''
    const count = modeCount[mode.value]
    const candidates = dishes.value.filter((d) => {
        if (avoidSpicy.value && (d.flavor || '').includes('辣')) return false
        if (preferredFlavors.value.length && !preferredFlavors.value.includes(d.flavor)) return false
        return true
    })
    const candidatesTotal = candidates.length

    if (candidates.length < count) {
        result.value = null
        drawError.value = `符合条件的菜品只有 ${candidates.length} 道，抽 ${count} 道不够，请减少条件试试`
        return
    }

    const picked = []
    while (picked.length < count) {
        picked.push(candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0])
    }
    result.value = { mode: mode.value, dishes: picked, poolSize: candidatesTotal }
}

// 重置推荐条件
function resetConditions() {
    mode.value = 'combo'
    avoidSpicy.value = false
    preferredFlavors.value = []
    result.value = null
    drawError.value = ''
}

// 页面初始化时加载数据
onMounted(() => {
    dishStore.fetchDishes(true)
    dictStore.load(true)
})
</script>

<template>
    <div class="recommend" v-loading="loading" element-loading-text="正在加载菜品数据…"
        element-loading-background="rgba(251, 247, 241, .72)">
        <div class="page-head">
            <h2 class="page-title">智能推荐</h2>
            <p class="page-desc">先按模式、忌口和口味偏好筛出候选菜品，再从候选列表里随机抽取。</p>
        </div>

        <section class="config-card">
            <div class="config-row">
                <div class="config-label">模式<span>必选</span></div>
                <div class="config-options">
                    <el-segmented v-model="mode" :options="modeOptions" class="mode-segmented" />
                    <span class="mode-desc">
                        {{ mode === 'combo' ? '随机抽取 4 道菜' : '随机抽取 2 道菜（外卖）' }}
                    </span>
                </div>
            </div>

            <div class="config-row">
                <div class="config-label">忌口<span>可选</span></div>
                <div class="config-options">
                    <el-check-tag :checked="avoidSpicy" @change="avoidSpicy = $event">不要辣</el-check-tag>
                </div>
            </div>

            <div class="config-row">
                <div class="config-label">口味偏好<span>可多选</span></div>
                <div class="config-options">
                    <el-check-tag v-for="f in flavorOptions" :key="f" :checked="preferredFlavors.includes(f)"
                        @change="toggleFlavor(f)">{{ f }}</el-check-tag>
                    <span class="mode-desc">不选 = 不限制口味</span>
                </div>
            </div>

            <div class="config-actions">
                <el-button type="primary" size="large" round @click="draw">开始随机抽菜</el-button>
                <el-button size="large" round @click="resetConditions">重置条件</el-button>
            </div>
        </section>

        <div v-if="error" class="load-error">
            <span>{{ error }}</span>
            <el-button type="primary" round @click="dishStore.fetchDishes(true)">重新加载</el-button>
        </div>

        <el-alert v-else-if="drawError" :title="drawError" type="warning" show-icon :closable="false" class="draw-error" />

        <template v-else-if="result">
            <div class="result-bar">
                <div class="result-info">
                    <span class="result-title">{{ result.mode === 'combo' ? '三菜一汤' : '外卖' }} · 随机抽出 {{ result.dishes.length }} 道</span>
                    <span>从符合条件的 {{ result.poolSize }} 道菜中随机抽取</span>
                </div>
                <el-button round @click="draw">换一批</el-button>
            </div>

            <div class="dish-grid" :class="{ 'dish-grid--two': result.dishes.length === 2 }">
                <DishCard v-for="d in result.dishes" :key="d.name" :dish="d" clickable @click="openTutorial(d)" />
            </div>
        </template>

        <div v-else class="start-hint">
            <el-empty :image-size="90" description="设置好条件后，点击“开始随机抽菜”吧～" />
        </div>

        <DishTutorial v-model="tutorialVisible" :dish="activeDish" />
    </div>
</template>

<style scoped>
.recommend {
    max-width: 1328px;
    margin: 0 auto;
    padding: 16px 24px 0;
}

.page-head {
    margin: 4px 4px 16px;
}

.config-card {
    padding: 8px 26px 16px;
    background: #FBF7F1;
    border-radius: 22px;
    box-shadow: 0 12px 30px rgba(120, 95, 70, .06);
}

.config-row {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px dashed #EDE2D3;
}

.config-row:last-of-type {
    border-bottom: 0;
}

.config-label {
    flex: none;
    width: 104px;
    padding-top: 7px;
    font-size: 14px;
    font-weight: 700;
    color: #3B342C;
}

.config-label span {
    display: block;
    margin-top: 3px;
    font-size: 11.5px;
    font-weight: 400;
    color: #A99C8C;
}

.config-options {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
    min-height: 36px;
}

.mode-desc {
    font-size: 13px;
    color: #6B5F52;
}

.mode-segmented {
    --el-segmented-bg-color: transparent;
    --el-segmented-padding: 0;
    --el-segmented-color: #4A423A;
    --el-segmented-item-selected-bg-color: #F3E4CB;
    --el-segmented-item-selected-color: #241F1A;
    --el-segmented-item-hover-bg-color: #F5EBDC;
    --el-segmented-item-hover-color: #241F1A;
    font-size: 14px;
}

.mode-segmented :deep(.el-segmented__item) {
    padding: 9px 20px;
}

.mode-segmented :deep(.el-segmented__item-selected) {
    border-radius: 999px;
}

.config-options :deep(.el-check-tag) {
    padding: 7px 16px;
    border: 1.5px solid #EADFD0;
    border-radius: 999px;
    background: #FFFDF9;
    color: #4A423A;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.2;
}

.config-options :deep(.el-check-tag:hover) {
    border-color: #D9B98C;
    background: #FFF8EF;
    color: #241F1A;
}

.config-options :deep(.el-check-tag.is-checked) {
    border-color: #1E1B18;
    background: #1E1B18;
    color: #fff;
    font-weight: 600;
}

.config-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    padding: 14px 0 2px;
}

.draw-error {
    max-width: 760px;
    margin: 16px auto 0;
}

.result-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 16px 4px 14px;
}

.result-info {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 16px;
    font-size: 14px;
    color: #6B5F52;
}

.result-info b {
    color: #2F5D3A;
}

.result-title {
    font-size: 16px;
    font-weight: 700;
    color: #241F1A;
}

.start-hint {
    margin-top: 14px;
    padding: 8px 0;
    background: #FBF7F1;
    border-radius: 22px;
    box-shadow: 0 12px 30px rgba(120, 95, 70, .05);
}

.dish-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 18px;
}

.dish-grid--two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    max-width: 630px;
}

@media (max-width: 1080px) {
    .dish-grid {
        grid-template-columns: repeat(2, 1fr);
    }
}

@media (max-width: 820px) {
    .config-card {
        padding: 4px 16px 12px;
        border-radius: 18px;
    }

    .config-row {
        flex-direction: column;
        gap: 8px;
    }

    .config-label {
        display: flex;
        align-items: baseline;
        gap: 8px;
        width: auto;
        padding-top: 0;
    }

    .config-label span {
        display: inline;
        margin: 0;
    }

    .dish-grid {
        gap: 12px;
    }

    .dish-grid--two {
        max-width: none;
    }
}

@media (max-width: 520px) {
    .dish-grid,
    .dish-grid--two {
        grid-template-columns: 1fr;
    }
}
</style>
