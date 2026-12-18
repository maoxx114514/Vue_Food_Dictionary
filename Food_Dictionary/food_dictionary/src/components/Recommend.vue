<script setup>
/* ===================================================================
   Recommend.vue —— 智能推荐（随机抽菜）
   两种模式：
   - 三菜一汤：随机抽 3 道菜（尽量一荤一素）+ 1 道汤
   - 外卖：随机抽 1 份主食 + 1 份荤/素配菜，每人一份
   可选限制：人数、整单预算、最长时长
   忌口：不要辣、不要海鲜、不吃某食材、不吃某道菜
   口味偏好：多选，只是“加权”——符合偏好的菜更容易被抽中，不强制

   菜品属性用到的字段（先记着，之后设计数据库表会用到）：
   name 菜名 / type 类型 / flavor 口味 / spicy 辣度(0-3) / ingredients 食材类型
   price 参考价格(元/份) / minutes 耗时(分钟) / kcal 热量 / scenes 场景 / difficulty 难度
   =================================================================== */
import { ref, computed, watch, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import DishCard from './DishCard.vue'
import DishTutorial from './DishTutorial.vue'
import { useDishStore } from '../stores/dish.js'
import { useDictionaryStore } from '../stores/dictionary.js'

const dishStore = useDishStore()
const dictStore = useDictionaryStore()
const { dishes, loading, error } = storeToRefs(dishStore)

/* 口味偏好 / 不吃食材 的候选项来自动态字典（只用已通过审核的） */
const flavorOptions = computed(() => dictStore.namesFor('flavors'))
const ingredientOptions = computed(() => dictStore.namesFor('ingredients'))

/* -------------------- 条件 -------------------- */
const mode = ref('combo')          // combo = 三菜一汤；takeout = 外卖
const people = ref(2)              // 人数 1~10
const budgetInput = ref('')        // 整单预算（元），空 = 不限
const maxMinutesInput = ref('')    // 最长时长（分钟），空 = 不限

// 忌口
const avoidSpicy = ref(false)
const avoidSeafood = ref(false)
const avoidIngredients = ref([])   // 不吃的食材类型（多选）
const avoidDishes = ref([])        // 不吃的菜（多选）

// 口味偏好（多选）
const preferredFlavors = ref([])

const modeOptions = [
    { label: '三菜一汤', value: 'combo' },
    { label: '外卖', value: 'takeout' }
]

const modeDesc = computed(() =>
    mode.value === 'combo'
        ? `随机搭配 3 道菜（尽量一荤一素）+ 1 道汤，整桌一起吃，共 ${people.value} 人`
        : `随机搭配 1 份主食 + 1 份荤/素配菜，每人一份，共 ${people.value} 人份`
)

/* -------------------- 结果 -------------------- */
const result = ref(null)
const drawError = ref('')

const tutorialVisible = ref(false)
const activeDish = ref(null)

function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

/* 条件一变，上一次的结果就作废 */
watch(
    [mode, people, budgetInput, maxMinutesInput, avoidSpicy, avoidSeafood, avoidIngredients, avoidDishes, preferredFlavors],
    () => {
        result.value = null
        drawError.value = ''
    },
    { deep: true }
)

/* -------------------- 小工具 -------------------- */
const minutesOf = (d) => d.minutes ?? (parseInt(String(d.time).replace(/\D/g, ''), 10) || 999)
const priceOf = (d) => d.price ?? 0

function toggleFlavor(flavor) {
    const index = preferredFlavors.value.indexOf(flavor)
    if (index > -1) preferredFlavors.value.splice(index, 1)
    else preferredFlavors.value.push(flavor)
}

/* 把“可选的数字输入”解析一下：空 = null（不限），否则必须是大于 0 的数字 */
function parseOptionalNumber(input, label) {
    const text = String(input).trim()
    if (!text) return null
    const n = Number(text)
    if (!Number.isFinite(n) || n <= 0) throw new Error(`${label}请填写大于 0 的数字`)
    return n
}

/* 口味偏好加权：符合偏好的菜权重 4，其它 1 —— 只是更容易抽到，不强制 */
function weightOf(dish) {
    return preferredFlavors.value.includes(dish.flavor) ? 4 : 1
}

/* 按权重随机抽 1 道 */
function pickWeighted(list) {
    const total = list.reduce((sum, d) => sum + weightOf(d), 0)
    let r = Math.random() * total
    for (const d of list) {
        r -= weightOf(d)
        if (r <= 0) return d
    }
    return list[list.length - 1]
}

/* 按权重依次抽 count 道不重复的菜 */
function pickDistinct(list, count) {
    const rest = [...list]
    const chosen = []
    while (chosen.length < count && rest.length) {
        const d = pickWeighted(rest)
        chosen.push(d)
        rest.splice(rest.indexOf(d), 1)
    }
    return chosen
}

/* 按忌口 + 时长过滤出候选池 */
function buildPool() {
    const maxMinutes = parseOptionalNumber(maxMinutesInput.value, '最长时长')

    return dishes.value.filter((d) => {
        // 不要辣：辣度 > 0 的都排除
        if (avoidSpicy.value && (d.spicy ?? 0) > 0) return false
        // 不要海鲜：主要食材里有海鲜类（字典 seafood 标记 + 关键词）的排除
        if (avoidSeafood.value && dictStore.isSeafoodDish(d)) return false
        // 不吃的食材
        if (d.ingredients.some((item) => avoidIngredients.value.includes(item))) return false
        // 不吃的菜
        if (avoidDishes.value.includes(d.name)) return false
        // 最长时长：单道菜耗时都不能超过
        if (maxMinutes !== null && minutesOf(d) > maxMinutes) return false
        return true
    })
}

/* 菜品类型 → 推荐角色（slot）：主食 / 荤菜 / 素菜 / 汤品 / 甜品 / 其他
   自定义新增的菜品类型也可以配角色，所以搭配不再按名称写死 */
const isSlot = (dish, slot) => dictStore.slotOfType(dish.type) === slot

/* 三菜一汤：1 汤 + 3 菜（尽量包含一荤一素；如果某类被忌口光了就不强求）
   菜的候选：非汤品、非甜品的类型（含主食 / 荤菜 / 素菜 / 其他） */
function drawComboOnce(pool) {
    const soups = pool.filter((d) => isSlot(d, 'soup'))
    const mains = pool.filter((d) => {
        const slot = dictStore.slotOfType(d.type)
        return slot !== 'soup' && slot !== 'dessert'
    })

    if (!soups.length) throw new Error('在这些条件里没有可用的汤品，放松一点忌口或时长限制试试')
    if (mains.length < 3) throw new Error('在这些条件里凑不够 3 道菜（汤品不算菜），放松一点限制试试')

    const needMeat = mains.some((d) => isSlot(d, 'meat'))
    const needVeg = mains.some((d) => isSlot(d, 'veg'))

    const chosen = []
    if (needMeat) chosen.push(pickWeighted(mains.filter((d) => isSlot(d, 'meat'))))
    if (needVeg) chosen.push(pickWeighted(mains.filter((d) => isSlot(d, 'veg') && !chosen.includes(d))))

    const rest = mains.filter((d) => !chosen.includes(d))
    while (chosen.length < 3 && rest.length) {
        const d = pickWeighted(rest)
        chosen.push(d)
        rest.splice(rest.indexOf(d), 1)
    }
    if (chosen.length < 3) throw new Error('凑不够 3 道菜，放松一点限制试试')

    return [...chosen, pickWeighted(soups)]
}

/* 外卖：1 主食 + 1 配菜（荤菜 / 素菜 / 其他类型） */
function drawTakeoutOnce(pool) {
    const staples = pool.filter((d) => isSlot(d, 'staple'))
    const sides = pool.filter((d) => {
        const slot = dictStore.slotOfType(d.type)
        return ['meat', 'veg', 'other'].includes(slot)
    })

    if (!staples.length) throw new Error('这些条件里没有可用的主食，外卖搭配需要一份主食')
    if (!sides.length) throw new Error('这些条件里没有可用的配菜（荤菜、素菜或其他类型），放松一点限制试试')

    return [pickWeighted(staples), pickWeighted(sides)]
}

/* 抽一次：返回完整的推荐结果；不满足预算就重新抽（最多 150 次） */
function drawOnce() {
    const p = Number(people.value)
    if (!Number.isInteger(p) || p < 1 || p > 10) throw new Error('人数请填写 1~10 之间的整数')
    if (!dishes.value.length) throw new Error('菜品数据还没加载好，请稍后再试')

    const budget = parseOptionalNumber(budgetInput.value, '预算')
    const pool = buildPool()
    if (!pool.length) throw new Error('没有符合条件的菜品，试着放宽忌口、预算或时长限制')

    for (let i = 0; i < 150; i++) {
        const picked = mode.value === 'combo' ? drawComboOnce(pool) : drawTakeoutOnce(pool)
        const sumPrice = picked.reduce((sum, d) => sum + priceOf(d), 0)

        // 三菜一汤：整桌总价 = 各菜价格之和
        // 外卖：每人一份主食+配菜，整单总价 = 单份价格 × 人数
        const totalPrice = mode.value === 'combo' ? sumPrice : sumPrice * p

        if (budget === null || totalPrice <= budget) {
            return {
                mode: mode.value,
                people: p,
                dishes: picked,
                totalPrice,
                perPerson: totalPrice / p,
                maxMinutes: Math.max(...picked.map(minutesOf)),
                totalKcal: picked.reduce((sum, d) => sum + (d.kcal || 0), 0) * (mode.value === 'combo' ? 1 : p)
            }
        }
    }

    throw new Error(`预算 ¥${budget} 内抽不到合适的搭配，试试提高预算或者放宽忌口 / 时长限制`)
}

/* 点击“开始随机抽菜 / 换一批” */
function draw() {
    drawError.value = ''
    try {
        result.value = drawOnce()
    } catch (e) {
        result.value = null
        drawError.value = e.message
    }
}

/* 重置全部条件 */
function resetConditions() {
    mode.value = 'combo'
    people.value = 2
    budgetInput.value = ''
    maxMinutesInput.value = ''
    avoidSpicy.value = false
    avoidSeafood.value = false
    avoidIngredients.value = []
    avoidDishes.value = []
    preferredFlavors.value = []
    result.value = null
    drawError.value = ''
}

onMounted(() => {
    dishStore.fetchDishes(true)
})
</script>

<template>
    <div class="recommend" v-loading="loading" element-loading-text="正在加载菜品数据…"
        element-loading-background="rgba(251, 247, 241, .72)">
        <header class="page-head">
            <h2 class="page-title">智能推荐</h2>
            <p class="page-desc">
                随机抽菜：先选三菜一汤或外卖，再按人数、预算、时长和忌口缩小范围；口味偏好会让对应口味的菜更容易被抽中。
            </p>
        </header>

        <!-- ================= 条件设置 ================= -->
        <section class="config-card">
            <!-- 模式 -->
            <div class="config-row">
                <div class="config-label">
                    模式
                    <span class="rule">必选</span>
                </div>
                <div class="config-options">
                    <el-segmented v-model="mode" :options="modeOptions" class="mode-segmented" />
                    <span class="mode-desc">{{ modeDesc }}</span>
                </div>
            </div>

            <!-- 人数 / 预算 / 时长 -->
            <div class="config-row">
                <div class="config-label">
                    限制
                    <span class="rule">都可选</span>
                </div>
                <div class="config-options">
                    <span class="field">人数</span>
                    <el-input-number v-model="people" :min="1" :max="10" controls-position="right"
                        class="people-input" />
                    <span class="field">整单预算（元）</span>
                    <el-input v-model="budgetInput" placeholder="不限，如 100" clearable inputmode="numeric"
                        class="optional-input" />
                    <span class="field">最长时长（分钟）</span>
                    <el-input v-model="maxMinutesInput" placeholder="不限，如 30" clearable inputmode="numeric"
                        class="optional-input" />
                </div>
            </div>

            <!-- 忌口 -->
            <div class="config-row">
                <div class="config-label">
                    忌口
                    <span class="rule">可多选</span>
                </div>
                <div class="config-options">
                    <el-check-tag :checked="avoidSpicy" @change="avoidSpicy = $event">不要辣</el-check-tag>
                    <el-check-tag :checked="avoidSeafood" @change="avoidSeafood = $event">不要海鲜</el-check-tag>
                    <el-select v-model="avoidIngredients" multiple collapse-tags collapse-tags-tooltip
                        placeholder="不吃某食材" class="avoid-select">
                        <el-option v-for="item in ingredientOptions" :key="item" :label="item" :value="item" />
                    </el-select>
                    <el-select v-model="avoidDishes" multiple filterable collapse-tags collapse-tags-tooltip
                        placeholder="不吃某道菜" class="avoid-select avoid-select--wide">
                        <el-option v-for="d in dishes" :key="d.name" :label="d.name" :value="d.name" />
                    </el-select>
                </div>
            </div>

            <!-- 口味偏好 -->
            <div class="config-row">
                <div class="config-label">
                    口味偏好
                    <span class="rule">可多选 · 加权</span>
                </div>
                <div class="config-options">
                    <el-check-tag v-for="f in flavorOptions" :key="f" :checked="preferredFlavors.includes(f)"
                        @change="toggleFlavor(f)">
                        {{ f }}
                    </el-check-tag>
                    <span class="mode-desc">不选 = 所有口味机会均等</span>
                </div>
            </div>

            <div class="config-actions">
                <el-button type="primary" size="large" round @click="draw">开始随机抽菜</el-button>
                <el-button size="large" round @click="resetConditions">重置条件</el-button>
            </div>
        </section>

        <!-- 数据加载失败 -->
        <div v-if="error" class="load-error">
            <span>{{ error }}</span>
            <el-button type="primary" round @click="dishStore.fetchDishes(true)">重新加载</el-button>
        </div>

        <!-- 抽菜失败（条件凑不出搭配） -->
        <el-alert v-else-if="drawError" :title="drawError" type="warning" show-icon :closable="false"
            class="draw-error" />

        <!-- 抽菜结果 -->
        <template v-else-if="result">
            <div class="result-bar">
                <div class="result-info">
                    <span class="result-title">{{ result.mode === 'combo' ? '三菜一汤' : '外卖' }} · {{ result.people }} 人</span>
                    <span class="result-stat">总价 <b>¥{{ result.totalPrice }}</b></span>
                    <span class="result-stat">人均 <b>¥{{ result.perPerson.toFixed(1) }}</b></span>
                    <span class="result-stat">最长耗时 <b>{{ result.maxMinutes }} 分钟</b></span>
                    <span class="result-stat">合计热量 <b>{{ result.totalKcal }} kcal</b></span>
                </div>
                <el-button round @click="draw">换一批</el-button>
            </div>

            <div class="dish-grid" :class="{ 'dish-grid--two': result.dishes.length === 2 }">
                <DishCard v-for="d in result.dishes" :key="d.name" :dish="d" clickable @click="openTutorial(d)" />
            </div>
        </template>

        <!-- 还没开始抽 -->
        <div v-else class="start-hint">
            <el-empty :image-size="90" description="设置好条件后，点击“开始随机抽菜”吧～" />
        </div>

        <!-- 烹饪教学弹窗（抽到的菜也能点开看做法） -->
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

/* ---------- 条件卡片 ---------- */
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
    white-space: nowrap;
}

.rule {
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
    font-size: 12.5px;
    color: #A99C8C;
}

/* 模式分段器：沿用首页的透明底 + 蜜桃色选中胶囊 */
.mode-segmented {
    --el-segmented-bg-color: transparent;
    --el-segmented-padding: 0;
    --el-segmented-color: #4A423A;
    --el-segmented-item-selected-bg-color: #F3E4CB;
    --el-segmented-item-selected-color: #241F1A;
    --el-segmented-item-hover-bg-color: #F5EBDC;
    --el-segmented-item-hover-color: #241F1A;
    font-size: 14.5px;
}

.mode-segmented :deep(.el-segmented__item) {
    padding: 9px 20px;
}

.mode-segmented :deep(.el-segmented__item-selected) {
    border-radius: 999px;
}

.mode-segmented :deep(.el-segmented__item.is-selected .el-segmented__item-label) {
    font-weight: 600;
}

.field {
    font-size: 13px;
    color: #6B5F52;
}

.people-input {
    width: 130px;
}

.optional-input {
    width: 180px;
}

.avoid-select {
    width: 180px;
}

.avoid-select--wide {
    width: 220px;
}

/* 忌口 / 口味偏好的胶囊（和全部餐食页同款） */
.config-options :deep(.el-check-tag) {
    padding: 7px 16px;
    border: 1.5px solid #EADFD0;
    border-radius: 999px;
    background: #FFFDF9;
    color: #4A423A;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.2;
    transition: background .15s ease, color .15s ease, border-color .15s ease;
    user-select: none;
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

/* ---------- 结果区 ---------- */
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
}

.result-title {
    font-size: 16px;
    font-weight: 700;
    color: #241F1A;
}

.result-stat {
    font-size: 14px;
    color: #6B5F52;
}

.result-stat b {
    font-size: 15.5px;
    color: #2F5D3A;
}

.start-hint {
    margin-top: 14px;
    padding: 8px 0;
    background: #FBF7F1;
    border-radius: 22px;
    box-shadow: 0 12px 30px rgba(120, 95, 70, .05);
}

/* 菜品网格：和首页保持 4 / 2 / 1 列 */
.dish-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 18px;
}

/* 外卖只有 2 张卡片：两列排、宽度接近四列布局时的单卡宽度 */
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
        align-items: stretch;
        gap: 8px;
    }

    .config-options {
        width: 100%;
    }

    .config-label {
        display: flex;
        align-items: baseline;
        gap: 8px;
        width: auto;
        padding-top: 0;
    }

    .rule {
        display: inline;
        margin-top: 0;
    }

    .people-input,
    .optional-input,
    .avoid-select,
    .avoid-select--wide {
        width: 100%;
    }

    .dish-grid {
        grid-template-columns: 1fr 1fr;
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
