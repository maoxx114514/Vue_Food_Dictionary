<script setup>
/* ===================================================================
   AllDishes.vue —— 全部餐食（主动找菜 + 烹饪教学）
   技术点：
   - 菜品数据来自 Pinia 的 dish store（内部是 Axios 请求 GET /api/dishes）
   - 筛选条件放在 Pinia 的 filter store，切页面回来条件还在
   - 点击菜品卡片 → 打开 DishTutorial 弹窗看烹饪步骤
   =================================================================== */
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import DishCard from './DishCard.vue'
import DishTutorial from './DishTutorial.vue'
import { useDishStore } from '../stores/dish.js'
import { useFilterStore } from '../stores/filter.js'
import { useDictionaryStore } from '../stores/dictionary.js'
import { difficultyChoices, sortOptions } from '../data/options.js'

const dishStore = useDishStore()
const filterStore = useFilterStore()
const dictStore = useDictionaryStore()

/* 分类 / 口味 / 菜品类型 / 主要食材 / 适用场景 的候选项来自动态字典，只展示「已通过审核」的选项 */
const categoryOptions = computed(() => dictStore.namesFor('categories'))
const flavorChoices = computed(() => ['全部', ...dictStore.namesFor('flavors')])
const typeChoices = computed(() => ['全部', ...dictStore.namesFor('dishTypes')])
const ingredientOptions = computed(() => dictStore.namesFor('ingredients'))
const sceneOptions = computed(() => dictStore.namesFor('scenes'))

/* 从 store 里取出数据/条件，方便在模板里直接用 */
const { dishes, loading, error } = storeToRefs(dishStore)
const {
    keyword,
    sortBy,
    flavor,
    type,
    difficulty,
    cats,
    ingredients,
    scenes,
    filteredDishes,
    hasFilter
} = storeToRefs(filterStore)
const { toggleCat, toggleIngredient, toggleScene, resetAll } = filterStore

/* ---------------- 烹饪教学弹窗 ---------------- */
const tutorialVisible = ref(false)
const activeDish = ref(null)

function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

/* 进入页面时通过 Axios 拉取菜品；store 内有缓存，切换页面不会重复请求 */
onMounted(() => {
    /* 每次进入页面都拉取最新菜品，后台审核通过后立即能看到新菜 */
    dishStore.fetchDishes(true)
    /* 同时刷新动态字典：后台刚审核通过的自定义选项马上出现在筛选里 */
    dictStore.load(true)
})
</script>

<template>
    <div class="all-dishes" v-loading="loading" element-loading-text="正在加载菜品数据…"
        element-loading-background="rgba(251, 247, 241, .72)">
        <header class="page-head">
            <div>
                <h2 class="page-title">全部餐食</h2>
                <p class="page-desc">像挑视频一样挑菜：先按分类、口味、菜品类型选一个大类，再用食材、场景和难度叠加限制；点击任意卡片查看烹饪教学。</p>
            </div>
        </header>

        <!-- ================= 筛选区 ================= -->
        <section class="filter-card">
            <!-- 分类：多选，满足其一 -->
            <div class="filter-row">
                <div class="filter-label">
                    分类
                    <span class="rule">多选 · 满足其一</span>
                </div>
                <div class="filter-options">
                    <el-check-tag v-for="c in categoryOptions" :key="c" :checked="cats.includes(c)"
                        @change="toggleCat(c)">
                        {{ c }}
                    </el-check-tag>
                </div>
            </div>

            <!-- 口味：单选 -->
            <div class="filter-row">
                <div class="filter-label">
                    口味
                    <span class="rule">单选</span>
                </div>
                <div class="filter-options">
                    <el-check-tag v-for="f in flavorChoices" :key="f" :checked="flavor === f" @change="flavor = f">
                        {{ f }}
                    </el-check-tag>
                </div>
            </div>

            <!-- 菜品类型：单选 -->
            <div class="filter-row">
                <div class="filter-label">
                    菜品类型
                    <span class="rule">单选</span>
                </div>
                <div class="filter-options">
                    <el-check-tag v-for="t in typeChoices" :key="t" :checked="type === t" @change="type = t">
                        {{ t }}
                    </el-check-tag>
                </div>
            </div>

            <!-- 食材：多选，条件叠加 -->
            <div class="filter-row">
                <div class="filter-label">
                    食材
                    <span class="rule">多选 · 需同时包含</span>
                </div>
                <div class="filter-options">
                    <el-check-tag v-for="item in ingredientOptions" :key="item"
                        :checked="ingredients.includes(item)" @change="toggleIngredient(item)">
                        {{ item }}
                    </el-check-tag>
                </div>
            </div>

            <!-- 场景：多选，满足其一 -->
            <div class="filter-row">
                <div class="filter-label">
                    场景
                    <span class="rule">多选 · 满足其一</span>
                </div>
                <div class="filter-options">
                    <el-check-tag v-for="item in sceneOptions" :key="item" :checked="scenes.includes(item)"
                        @change="toggleScene(item)">
                        {{ item }}
                    </el-check-tag>
                </div>
            </div>

            <!-- 难度：单选 -->
            <div class="filter-row">
                <div class="filter-label">
                    难度
                    <span class="rule">单选</span>
                </div>
                <div class="filter-options">
                    <el-check-tag v-for="d in difficultyChoices" :key="d" :checked="difficulty === d"
                        @change="difficulty = d">
                        {{ d }}
                    </el-check-tag>
                </div>
            </div>

            <!-- 搜索 + 排序 -->
            <div class="filter-row filter-row--tools">
                <div class="filter-label">
                    搜索
                    <span class="rule">菜名 / 标签 / 食材</span>
                </div>
                <div class="filter-options">
                    <el-input v-model="keyword" class="keyword-input" placeholder="比如：番茄、高蛋白、鸡肉" clearable />
                    <el-select v-model="sortBy" class="sort-select">
                        <el-option v-for="s in sortOptions" :key="s.value" :label="s.label" :value="s.value" />
                    </el-select>
                </div>
            </div>
        </section>

        <!-- 数据加载失败时的提示 + 重试 -->
        <div v-if="error" class="load-error">
            <span>{{ error }}</span>
            <el-button type="primary" round @click="dishStore.fetchDishes(true)">重新加载</el-button>
        </div>

        <!-- ================= 结果统计 + 已选条件 ================= -->
        <div v-if="!error" class="result-bar">
            <div class="result-count">
                共找到 <b>{{ filteredDishes.length }}</b> 道菜
                <span v-if="filteredDishes.length !== dishes.length" class="result-all">/ 共 {{ dishes.length }} 道</span>
            </div>

            <div v-if="hasFilter" class="result-active">
                <el-tag v-if="flavor !== '全部'" closable effect="plain" @close="flavor = '全部'">口味：{{ flavor }}</el-tag>
                <el-tag v-if="type !== '全部'" closable effect="plain" @close="type = '全部'">菜品类型：{{ type }}</el-tag>
                <el-tag v-for="item in cats" :key="'c-' + item" closable effect="plain"
                    @close="toggleCat(item)">分类：{{ item }}</el-tag>
                <el-tag v-for="item in ingredients" :key="'i-' + item" closable effect="plain"
                    @close="toggleIngredient(item)">食材：{{ item }}</el-tag>
                <el-tag v-for="item in scenes" :key="'s-' + item" closable effect="plain"
                    @close="toggleScene(item)">场景：{{ item }}</el-tag>
                <el-tag v-if="difficulty !== '全部'" closable effect="plain"
                    @close="difficulty = '全部'">难度：{{ difficulty }}</el-tag>
                <el-tag v-if="keyword.trim()" closable effect="plain"
                    @close="keyword = ''">关键词：{{ keyword.trim() }}</el-tag>
                <el-button link type="primary" @click="resetAll">清空筛选</el-button>
            </div>
        </div>

        <!-- ================= 菜品网格 ================= -->
        <div v-if="!error && filteredDishes.length" class="dish-grid">
            <DishCard v-for="d in filteredDishes" :key="d.name" :dish="d" clickable @click="openTutorial(d)" />
        </div>

        <el-empty v-else-if="!error && !loading" :image-size="90" description="没有符合条件的菜品，试着减少一两个条件吧～">
            <el-button type="primary" round @click="resetAll">清空筛选</el-button>
        </el-empty>

        <!-- 烹饪教学弹窗 -->
        <DishTutorial v-model="tutorialVisible" :dish="activeDish" />
    </div>
</template>

<style scoped>
.all-dishes {
    max-width: 1328px;
    margin: 0 auto;
    padding: 16px 24px 0;
}

.page-head {
    margin: 4px 4px 16px;
}

/* ---------- 筛选卡片：沿用首页面板的奶油色 + 圆角 ---------- */
.filter-card {
    padding: 6px 26px;
    background: #FBF7F1;
    border-radius: 22px;
    box-shadow: 0 12px 30px rgba(120, 95, 70, .06);
}

.filter-row {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px dashed #EDE2D3;
}

.filter-row:last-child {
    border-bottom: 0;
}

.filter-label {
    flex: none;
    width: 104px;
    padding-top: 7px;
    font-size: 14px;
    font-weight: 700;
    color: #3B342C;
    white-space: nowrap;
}

/* 规则说明：单选 / 多选 · 需同时包含 … */
.rule {
    display: block;
    margin-top: 3px;
    font-size: 11.5px;
    font-weight: 400;
    color: #A99C8C;
}

.filter-options {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-height: 36px;
}

/* el-check-tag 当成“筛选胶囊”用：未选 = 奶油底描边，选中 = 墨黑底白字 */
.filter-options :deep(.el-check-tag) {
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

.filter-options :deep(.el-check-tag:hover) {
    border-color: #D9B98C;
    background: #FFF8EF;
    color: #241F1A;
}

.filter-options :deep(.el-check-tag.is-checked) {
    border-color: #1E1B18;
    background: #1E1B18;
    color: #fff;
    font-weight: 600;
}

/* 搜索框 / 排序下拉 */
.keyword-input {
    width: 300px;
}

.sort-select {
    width: 190px;
}

/* ---------- 结果统计 + 已选条件 ---------- */
.result-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 16px 4px 14px;
}

.result-count {
    font-size: 14.5px;
    color: #6B5F52;
}

.result-count b {
    margin: 0 2px;
    font-size: 19px;
    color: #2F5D3A;
}

.result-all {
    font-size: 13px;
    color: #A99C8C;
}

.result-active {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

/* ---------- 菜品网格：和首页保持 4 / 2 / 1 列 ---------- */
.dish-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 18px;
}

@media (max-width: 1080px) {
    .dish-grid {
        grid-template-columns: repeat(2, 1fr);
    }
}

@media (max-width: 820px) {
    .filter-card {
        padding: 4px 16px;
        border-radius: 18px;
    }

    .filter-row {
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
    }

    .filter-options {
        width: 100%;
    }

    .filter-label {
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

    .keyword-input,
    .sort-select {
        width: 100%;
    }

    .dish-grid {
        grid-template-columns: 1fr 1fr;
        gap: 12px;
    }
}

@media (max-width: 520px) {
    .dish-grid {
        grid-template-columns: 1fr;
    }
}
</style>
