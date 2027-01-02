<!-- [文件说明] 首页：组合轮播图、口味切换、菜品列表和烹饪教学弹窗 -->

<template>
    <div class="home-index">
        <Banner :dishes="dishes" />

        <main class="panel" v-loading="loading" element-loading-text="正在加载菜品数据…"
            element-loading-background="rgba(238, 249, 255, .78)">
            <Tabs v-model="activeFlavor" :flavors="flavors" :count="filteredDishes.length" />
            <List :dishes="filteredDishes" :loading="loading" :error="error"
                @select="openTutorial" @reload="reloadDishes" />
        </main>

        <Popup v-model="tutorialVisible" :dish="activeDish" />
    </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import Popup from '../common/Popup.vue'
import Banner from './Banner.vue'
import Tabs from './Tabs.vue'
import List from './List.vue'
import { useDishStore } from '../../store/dish.js'
import { useDictStore } from '../../store/dict.js'

// 菜品状态实例
const dishStore = useDishStore()
// 字典状态实例
const dictStore = useDictStore()
const { dishes, loading, error } = storeToRefs(dishStore)

// 口味列表
const flavors = computed(() => dictStore.namesFor('flavors'))
// 当前选中的口味
const activeFlavor = ref('')

// 口味列表变化时保证当前选中项仍然有效
watch(flavors, (list) => {
    if (!list.includes(activeFlavor.value)) activeFlavor.value = list[0] || ''
}, { immediate: true })

// 首页展示逻辑：按当前口味筛选，按创建时间和编号倒序排列，最后只取前四道
const filteredDishes = computed(() => {
    // 第一步：只留下当前口味的菜品
    const sameFlavorDishes = dishes.value.filter((dish) => dish.flavor === activeFlavor.value)

    // 第二步：复制一份再排序，避免直接改变 store 里的菜品顺序
    const sortedDishes = sameFlavorDishes.slice()
    sortedDishes.sort((a, b) => {
        const timeA = Date.parse(a.createdAt) || 0
        const timeB = Date.parse(b.createdAt) || 0

        // 先按创建时间倒序：越新越靠前
        if (timeA !== timeB) return timeB - timeA

        // 创建时间相同时，再按编号倒序，保证顺序稳定
        const idA = Number(a.id) || 0
        const idB = Number(b.id) || 0
        return idB - idA
    })

    // 第三步：首页每个口味只展示最新的四道菜
    return sortedDishes.slice(0, 4)
})

// 烹饪教学弹窗开关
const tutorialVisible = ref(false)
// 当前查看的菜品
const activeDish = ref(null)

// 打开烹饪教学弹窗
function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

// 重新加载菜品
function reloadDishes() {
    dishStore.load(true)
}

// 页面初始化时加载数据
onMounted(() => {
    dishStore.load(true)
    dictStore.load(true)
})
</script>

<style scoped>
.panel {
    position: relative;
    z-index: 10;
    max-width: 1280px;
    margin: -26px auto 0;
    padding: 24px 34px 34px;
    border: 1px solid var(--arc-line);
    border-radius: 14px;
    background-color: var(--arc-paper);
    background-image:
        radial-gradient(circle at 100% 0, transparent 0 88px, rgba(47, 127, 255, .06) 88px 104px, transparent 104px),
        radial-gradient(rgba(22, 54, 95, .035) 1px, transparent 1px),
        linear-gradient(180deg, rgba(255, 255, 255, .65), rgba(255, 255, 255, .1));
    background-size: auto, 14px 14px, 100% 100%;
    box-shadow: 8px 9px 0 var(--arc-shadow), 0 24px 48px rgba(30, 98, 164, .14);
}

.panel::before {
    content: "TODAY'S MENU";
    position: absolute;
    top: -15px;
    left: 30px;
    z-index: 2;
    padding: 5px 16px;
    border-radius: 4px;
    background: linear-gradient(135deg, var(--arc-sky), var(--arc-blue));
    color: #fff;
    font-size: 11.5px;
    font-weight: 800;
    letter-spacing: 1.5px;
    line-height: 1.35;
    transform: skewX(-8deg);
    box-shadow: 3px 3px 0 rgba(17, 59, 112, .20);
}

.panel::after {
    content: 'MENU / 01';
    position: absolute;
    top: -15px;
    right: 30px;
    z-index: 2;
    padding: 5px 13px;
    border: 1px solid var(--arc-line);
    border-radius: 4px;
    background: rgba(255, 253, 247, .9);
    color: var(--arc-blue-deep);
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 1.3px;
    line-height: 1.35;
    transform: skewX(-8deg);
    box-shadow: 3px 3px 0 rgba(255, 224, 102, .9);
}

@media (max-width: 820px) {
    .panel {
        margin: -20px 14px 0;
        padding: 18px 16px 24px;
        border-radius: 12px;
    }

    .panel::before {
        top: -13px;
        left: 18px;
        padding: 4px 12px;
        font-size: 10.5px;
    }

    .panel::after {
        top: -13px;
        right: 18px;
        padding: 4px 10px;
        font-size: 9.5px;
    }
}
</style>
