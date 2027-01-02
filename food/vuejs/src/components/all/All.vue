<!-- [文件说明] 全部餐食页：按口味、场景和关键词筛选菜品 -->

<template>
    <div class="all-dishes" v-loading="loading" element-loading-text="正在加载菜品数据…"
        element-loading-background="rgba(238, 249, 255, .78)">
        <header class="page-head">
            <span class="page-kicker">FOOD ARCHIVE / ALL MENU</span>
            <h2 class="page-title">全部餐食</h2>
            <p class="page-desc">按口味和场景筛选，或者直接搜索菜名；点击任意卡片查看烹饪教学。</p>
        </header>

        <section class="filter-card">
            <div class="filter-row">
                <div class="filter-label">口味<span class="rule">单选</span></div>
                <div class="filter-options">
                    <el-check-tag v-for="f in flavorChoices" :key="f" :checked="filters.flavor === f"
                        @change="filters.flavor = f">{{ f }}</el-check-tag>
                </div>
            </div>

            <div class="filter-row">
                <div class="filter-label">场景<span class="rule">多选 · 满足其一</span></div>
                <div class="filter-options">
                    <el-check-tag v-for="item in sceneOptions" :key="item" :checked="filters.scenes.includes(item)"
                        @change="toggleScene(item)">{{ item }}</el-check-tag>
                </div>
            </div>

            <div class="filter-row filter-row--tools">
                <div class="filter-label">搜索<span class="rule">菜名 / 口味 / 场景 / 食材</span></div>
                <div class="filter-options">
                    <el-input v-model="filters.keyword" class="keyword-input" placeholder="比如：番茄、清淡、早餐、鸡肉" clearable />
                </div>
            </div>
        </section>

        <div v-if="error" class="load-error">
            <span>{{ error }}</span>
            <el-button type="primary" round @click="dishStore.load(true)">重新加载</el-button>
        </div>

        <div v-if="!error" class="result-bar">
            <div class="result-count">
                共找到 <b>{{ filteredDishes.length }}</b> 道菜
                <span v-if="filteredDishes.length !== dishes.length" class="result-all">/ 共 {{ dishes.length }} 道</span>
            </div>
            <div v-if="hasFilter" class="result-active">
                <el-tag v-if="filters.flavor !== '全部'" closable effect="plain" @close="filters.flavor = '全部'">口味：{{ filters.flavor }}</el-tag>
                <el-tag v-for="item in filters.scenes" :key="'s-' + item" closable effect="plain"
                    @close="toggleScene(item)">场景：{{ item }}</el-tag>
                <el-tag v-if="filters.keyword.trim()" closable effect="plain"
                    @close="filters.keyword = ''">关键词：{{ filters.keyword.trim() }}</el-tag>
                <el-button link type="primary" @click="resetAll">清空筛选</el-button>
            </div>
        </div>

        <div v-if="!error && filteredDishes.length" class="dish-grid">
            <Card v-for="d in filteredDishes" :key="d.name" :dish="d" clickable @click="openTutorial(d)" />
        </div>

        <el-empty v-else-if="!error && !loading" :image-size="90" description="没有符合条件的菜品，试着减少一两个条件吧～">
            <el-button type="primary" round @click="resetAll">清空筛选</el-button>
        </el-empty>

        <Popup v-model="tutorialVisible" :dish="activeDish" />
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import Card from '../common/Card.vue'
import Popup from '../common/Popup.vue'
import { useDishStore } from '../../store/dish.js'
import { useFilterStore } from '../../store/filter.js'
import { useDictStore } from '../../store/dict.js'

// 菜品状态实例
const dishStore = useDishStore()
// 筛选条件实例
const filterStore = useFilterStore()
// 字典状态实例
const dictStore = useDictStore()

// 口味筛选项（含“全部”）
const flavorChoices = computed(() => ['全部', ...dictStore.namesFor('flavors')])
// 场景可选项
const sceneOptions = computed(() => dictStore.namesFor('scenes'))

const { dishes, loading, error } = storeToRefs(dishStore)
const { filters, filteredDishes, hasFilter } = storeToRefs(filterStore)
const { toggleScene, resetAll } = filterStore

// 烹饪教学弹窗开关
const tutorialVisible = ref(false)
// 当前查看的菜品
const activeDish = ref(null)

// 打开烹饪教学弹窗
function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

// 页面初始化时加载数据
onMounted(() => {
    dishStore.load(true)
    dictStore.load(true)
})
</script>

<style scoped>
.all-dishes {
    max-width: 1328px;
    margin: 0 auto;
    padding: 16px 24px 0;
}

.page-head {
    margin: 2px 0 16px;
}

.filter-card {
    position: relative;
    padding: 6px 26px;
    border: 1px solid var(--arc-line);
    border-radius: 14px;
    background-color: var(--arc-paper);
    background-image:
        radial-gradient(rgba(22, 54, 95, .035) 1px, transparent 1px),
        linear-gradient(180deg, rgba(255, 255, 255, .65), rgba(255, 255, 255, .1));
    background-size: 14px 14px, 100% 100%;
    box-shadow: 6px 7px 0 var(--arc-shadow), 0 18px 36px rgba(30, 98, 164, .12);
}

.filter-card::before {
    content: 'FILTER';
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

.filter-row {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px dashed #CFE9FF;
}

.filter-row:last-child {
    border-bottom: 0;
}

.filter-label {
    flex: none;
    width: 144px;
    padding-top: 7px;
    font-size: 14px;
    font-weight: 800;
    color: var(--arc-ink);
    white-space: nowrap;
}

.rule {
    display: block;
    margin-top: 3px;
    font-size: 11.5px;
    font-weight: 400;
    line-height: 1.4;
    color: #7C9DBE;
    white-space: normal;
}

.filter-options {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-height: 36px;
}

.filter-options :deep(.el-check-tag) {
    padding: 7px 16px;
    border: 1.5px solid var(--arc-line-strong);
    border-radius: 8px;
    background: var(--arc-paper);
    color: #2D5D90;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.2;
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .07);
    transition: background .15s ease, color .15s ease, border-color .15s ease;
    user-select: none;
}

.filter-options :deep(.el-check-tag:hover) {
    border-color: #69B9FF;
    background: #EEF9FF;
    color: var(--arc-ink);
}

.filter-options :deep(.el-check-tag.is-checked) {
    border-color: var(--arc-blue);
    background: linear-gradient(135deg, var(--arc-sky), var(--arc-blue));
    color: #fff;
    font-weight: 700;
    box-shadow: 3px 3px 0 rgba(17, 59, 112, .18);
}

.keyword-input {
    width: 300px;
}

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
    color: var(--arc-text-regular);
}

.result-count b {
    margin: 0 2px;
    font-size: 19px;
    font-weight: 800;
    color: var(--arc-blue-deep);
}

.result-all {
    font-size: 13px;
    color: #7C9DBE;
}

.result-active {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

.all-dishes :deep(.el-empty) {
    padding: 36px 0;
    border: 1px dashed var(--arc-line-strong);
    border-radius: 14px;
    background: rgba(255, 253, 247, .72);
}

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
        border-radius: 12px;
    }

    .filter-card::before {
        top: -11px;
        left: 18px;
        padding: 3px 11px;
        font-size: 9.5px;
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

    .keyword-input {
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
