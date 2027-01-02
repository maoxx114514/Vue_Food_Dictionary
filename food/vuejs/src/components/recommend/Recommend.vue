<!-- [文件说明] 随机推荐页：先筛选再随机抽取菜品 -->

<template>
    <div class="recommend" v-loading="loading" element-loading-text="正在加载菜品数据…"
        element-loading-background="rgba(238, 249, 255, .78)">
        <div class="page-head">
            <span class="page-kicker">FOOD ARCHIVE / RECOMMEND</span>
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
                    <el-check-tag :checked="avoidSpicy" @change="setAvoidSpicy">不要辣</el-check-tag>
                </div>
            </div>

            <div class="config-row">
                <div class="config-label">口味偏好<span>可多选</span></div>
                <div class="config-options">
                    <el-check-tag v-for="f in flavorOptions" :key="f" :checked="preferredFlavors.includes(f)"
                        :disabled="avoidSpicy && isSpicyFlavor(f)"
                        :title="avoidSpicy && isSpicyFlavor(f) ? '已选择“不要辣”，辣味偏好不可选' : undefined"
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
            <el-button type="primary" round @click="dishStore.load(true)">重新加载</el-button>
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
                <Card v-for="d in result.dishes" :key="d.name" :dish="d" clickable @click="openTutorial(d)" />
            </div>
        </template>

        <div v-else class="start-hint">
            <el-empty :image-size="90" description="设置好条件后，点击“开始随机抽菜”吧～" />
        </div>

        <Popup v-model="tutorialVisible" :dish="activeDish" />
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import Card from '../common/Card.vue'
import Popup from '../common/Popup.vue'
import { useDishStore } from '../../store/dish.js'
import { useDictStore } from '../../store/dict.js'

// 菜品状态实例
const dishStore = useDishStore()
// 字典状态实例
const dictStore = useDictStore()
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
// 是否已经抽过一次；抽过后条件变化就自动重抽
const hasDrawn = ref(false)
// 抽取失败时的提示
const drawError = ref('')
// 烹饪教学弹窗开关
const tutorialVisible = ref(false)
// 当前查看的菜品
const activeDish = ref(null)

// 监听模式、忌口和口味偏好；只要已经抽过一次，条件变化就自动重抽
watch([mode, avoidSpicy, preferredFlavors], () => {
    // 先清掉上一次的旧提示，再由 draw 在需要时重新生成
    drawError.value = ''
    if (hasDrawn.value) draw()
}, { deep: true })

// 打开烹饪教学弹窗
function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

// 判断口味是否属于辣味
function isSpicyFlavor(flavor) {
    return (flavor || '').includes('辣')
}

// 切换忌口；开启“不要辣”时自动取消已选的辣味偏好
function setAvoidSpicy(value) {
    avoidSpicy.value = value
    if (value) {
        preferredFlavors.value = preferredFlavors.value.filter((flavor) => !isSpicyFlavor(flavor))
    }
}

// 切换口味偏好多选
function toggleFlavor(flavor) {
    if (avoidSpicy.value && isSpicyFlavor(flavor)) return
    const index = preferredFlavors.value.indexOf(flavor)
    if (index > -1) preferredFlavors.value.splice(index, 1)
    else preferredFlavors.value.push(flavor)
}

// 筛选候选菜品并从中随机抽取
function draw() {
    // 标记已经抽过一次，之后修改条件会自动重抽
    hasDrawn.value = true
    drawError.value = ''

    // 第一步：确定这次要抽几道菜（三菜一汤四道，外卖两道）
    const requiredCount = modeCount[mode.value]

    // 第二步：筛出所有符合条件的候选菜品
    const candidateDishes = dishes.value.filter((dish) => {
        if (avoidSpicy.value && isSpicyFlavor(dish.flavor)) return false
        if (preferredFlavors.value.length > 0 && !preferredFlavors.value.includes(dish.flavor)) return false
        return true
    })
    const candidateTotal = candidateDishes.length

    // 第三步：候选菜品不够就给出提示，不生成结果
    if (candidateTotal < requiredCount) {
        result.value = null
        drawError.value = `符合条件的菜品只有 ${candidateTotal} 道，抽 ${requiredCount} 道不够，请减少条件试试`
        return
    }

    // 第四步：逐道随机拿走一个候选，直到凑够数量；抽出后立即移出候选池，避免重复
    const pickedDishes = []
    while (pickedDishes.length < requiredCount) {
        const randomIndex = Math.floor(Math.random() * candidateDishes.length)
        const pickedDish = candidateDishes.splice(randomIndex, 1)[0]
        pickedDishes.push(pickedDish)
    }
    result.value = { mode: mode.value, dishes: pickedDishes, poolSize: candidateTotal }
}

// 重置推荐条件
function resetConditions() {
    hasDrawn.value = false
    mode.value = 'combo'
    avoidSpicy.value = false
    preferredFlavors.value = []
    result.value = null
    drawError.value = ''
}

// 页面初始化时加载数据
onMounted(() => {
    dishStore.load(true)
    dictStore.load(true)
})
</script>

<style scoped>
.recommend {
    max-width: 1328px;
    margin: 0 auto;
    padding: 16px 24px 0;
}

.page-head {
    margin: 2px 0 16px;
}

.config-card {
    position: relative;
    padding: 8px 26px 16px;
    border: 1px solid var(--arc-line);
    border-radius: 14px;
    background-color: var(--arc-paper);
    background-image:
        radial-gradient(rgba(22, 54, 95, .035) 1px, transparent 1px),
        linear-gradient(180deg, rgba(255, 255, 255, .65), rgba(255, 255, 255, .1));
    background-size: 14px 14px, 100% 100%;
    box-shadow: 6px 7px 0 var(--arc-shadow), 0 18px 36px rgba(30, 98, 164, .12);
}

.config-card::before {
    content: 'RANDOM PICK';
    position: absolute;
    top: -12px;
    left: 26px;
    z-index: 2;
    padding: 4px 13px;
    border-radius: 4px;
    background: var(--arc-ink);
    color: #fff;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.6px;
    line-height: 1.4;
    transform: skewX(-7deg);
    box-shadow: 3px 3px 0 var(--arc-yellow);
}

.config-row {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px dashed #CFE9FF;
}

.config-row:last-of-type {
    border-bottom: 0;
}

.config-label {
    flex: none;
    width: 104px;
    padding-top: 7px;
    font-size: 14px;
    font-weight: 800;
    color: var(--arc-ink);
}

.config-label span {
    display: block;
    margin-top: 3px;
    font-size: 11.5px;
    font-weight: 400;
    color: #7C9DBE;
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
    color: var(--arc-muted);
}

.mode-segmented {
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
    font-size: 14px;
    font-weight: 600;
}

.mode-segmented :deep(.el-segmented__item) {
    padding: 9px 20px;
}

.mode-segmented :deep(.el-segmented__item-selected) {
    border-radius: 8px;
    box-shadow: 3px 3px 0 rgba(17, 59, 112, .20);
}

.config-options :deep(.el-check-tag) {
    padding: 7px 16px;
    border: 1.5px solid var(--arc-line-strong);
    border-radius: 8px;
    background: var(--arc-paper);
    color: #2D5D90;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.2;
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .07);
}

.config-options :deep(.el-check-tag:hover) {
    border-color: #69B9FF;
    background: #EEF9FF;
    color: var(--arc-ink);
}

.config-options :deep(.el-check-tag.is-checked) {
    border-color: var(--arc-blue);
    background: linear-gradient(135deg, var(--arc-sky), var(--arc-blue));
    color: #fff;
    font-weight: 700;
    box-shadow: 3px 3px 0 rgba(17, 59, 112, .18);
}

.config-options :deep(.el-check-tag.is-disabled) {
    opacity: .42;
    filter: grayscale(.25);
    box-shadow: none;
    cursor: not-allowed;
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
    color: var(--arc-text-regular);
}

.result-info b {
    color: var(--arc-blue-deep);
}

.result-title {
    font-size: 16px;
    font-weight: 800;
    color: var(--arc-ink);
}

.start-hint {
    margin-top: 14px;
    padding: 8px 0;
    border: 1px dashed var(--arc-line-strong);
    border-radius: 14px;
    background: rgba(255, 253, 247, .76);
    box-shadow: 4px 4px 0 rgba(25, 83, 145, .08);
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
        border-radius: 12px;
    }

    .config-card::before {
        top: -11px;
        left: 18px;
        padding: 3px 11px;
        font-size: 9.5px;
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
