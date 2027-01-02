<script setup>
// [文件说明] 首页：轮播图、口味切换和最新菜品

import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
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

// 口味列表
const flavors = computed(() => dictStore.namesFor('flavors'))
// 当前选中的口味
const activeFlavor = ref('')

// 监听状态变化并刷新数据
watch(flavors, (list) => {
    if (!list.includes(activeFlavor.value)) activeFlavor.value = list[0] || ''
}, { immediate: true })

// 按当前筛选条件得到的菜品列表
const filteredDishes = computed(() => dishes.value
    .filter((d) => d.flavor === activeFlavor.value)
    .slice()
    .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
        || (Number(b.id) || 0) - (Number(a.id) || 0))
    .slice(0, 4))

// 烹饪教学弹窗开关
const tutorialVisible = ref(false)
// 当前查看的菜品
const activeDish = ref(null)

// 打开烹饪教学弹窗
function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

// 轮播图总页数
const slideCount = 3
// 当前轮播下标
const current = ref(0)
// 轮播使用的菜品
const heroDishes = ref([])

// 轮播页配置
const slides = computed(() => [
    {
        theme: 'peach',
        title: '今天吃什么？',
        desc: '根据口味和场景，找到适合你的那一餐',
        dish: heroDishes.value[0],
        fallback: '🍱',
        actions: [
            { label: '去推荐', to: '/home/recommend', primary: true },
            { label: '浏览全部餐食', to: '/home/all' }
        ]
    },
    {
        theme: 'blush',
        title: '一日三餐，清爽一点',
        desc: '高蛋白、少油少盐，三十分钟就能端上桌',
        dish: heroDishes.value[1],
        fallback: '🍱',
        actions: [
            { label: '看看本周菜单', to: '/home/all', primary: true },
            { label: '按口味筛选', to: '/home/recommend' }
        ]
    },
    {
        theme: 'upload',
        title: '分享你的拿手菜',
        desc: '上传食谱，让更多人吃到你的好味道',
        dish: heroDishes.value[2],
        fallback: '🍳',
        actions: [
            { label: '上传食谱', to: '/home/upload', primary: true },
            { label: '我的食谱', to: '/home/profile' }
        ]
    }
])

// 从有图菜品中挑选轮播菜品
function pickHeroDishes() {
    const withImage = dishes.value
    const pool = (withImage.length ? withImage : dishes.value).slice()
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    const picked = []
    for (const dish of pool) {
        if (picked.length >= slideCount) break
        if (!picked.some((p) => p.name === dish.name)) picked.push(dish)
    }
    while (picked.length < slideCount && pool.length) picked.push(pool[picked.length % pool.length])
    heroDishes.value = picked
}

// 监听状态变化并刷新数据
watch(dishes, pickHeroDishes, { immediate: true })

let timer = null

// 切换到指定轮播页
function goTo(index) {
    current.value = (index + slideCount) % slideCount
}

// 切换到下一张
function next() {
    goTo(current.value + 1)
}

// 开启自动轮播
function startAuto() {
    stopAuto()
    timer = setInterval(next, 5000)
}

// 停止自动轮播
function stopAuto() {
    if (timer) clearInterval(timer)
    timer = null
}

// 页面初始化时加载数据
onMounted(() => {
    startAuto()
    dishStore.fetchDishes(true)
    dictStore.load(true)
})
// 离开页面前清理资源
onBeforeUnmount(stopAuto)
</script>

<template>
    <div class="home-index">
        <section class="hero" @mouseenter="stopAuto" @mouseleave="startAuto">
            <article v-for="(s, index) in slides" :key="s.theme" class="slide" :class="[`slide--${s.theme}`, { active: current === index }]">
                <div class="slide-inner">
                    <div class="hero-text">
                        <h1>{{ s.title }}</h1>
                        <p>{{ s.desc }}</p>
                        <div class="hero-actions">
                            <el-button v-for="a in s.actions" :key="a.to" tag="router-link" :to="a.to" round size="large"
                                :type="a.primary ? 'primary' : undefined" :class="{ 'hero-light': !a.primary }">
                                {{ a.label }}
                            </el-button>
                        </div>
                    </div>
                    <div class="hero-media">
                        <img :src="s.dish ? s.dish.imageUrl : '/icons/1f37d.svg'" :alt="s.dish?.name || '菜品'" />
                    </div>
                </div>
            </article>

            <el-button class="car-btn car-prev" circle size="large" aria-label="上一张" @click="goTo(current - 1)">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"
                    stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
            </el-button>
            <el-button class="car-btn car-next" circle size="large" aria-label="下一张" @click="goTo(current + 1)">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"
                    stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
            </el-button>

            <div class="car-dots">
                <button v-for="i in slideCount" :key="i" class="car-dot" :class="{ active: current === i - 1 }"
                    type="button" :aria-label="`第 ${i} 张`" @click="goTo(i - 1)"></button>
            </div>
        </section>

        <main class="panel" v-loading="loading" element-loading-text="正在加载菜品数据…"
            element-loading-background="rgba(251, 247, 241, .72)">
            <div class="tabs">
                <el-segmented v-model="activeFlavor" :options="flavors" class="tabs-segmented" />
            </div>

            <div v-if="error" class="load-error">
                <span>{{ error }}</span>
                <el-button type="primary" round @click="dishStore.fetchDishes(true)">重新加载</el-button>
            </div>

            <div v-if="!error && filteredDishes.length" class="dish-grid">
                <DishCard v-for="d in filteredDishes" :key="d.id || d.name" :dish="d" clickable @click="openTutorial(d)" />
            </div>

            <el-empty v-else-if="!error && !loading" :image-size="80" description="这个口味下还没有菜品哦～" />
        </main>

        <DishTutorial v-model="tutorialVisible" :dish="activeDish" />
    </div>
</template>

<style scoped>
.hero {
    position: relative;
    height: clamp(310px, 22.5vw, 400px);
    overflow: hidden;
    background: #FBF7F1;
}

.slide {
    position: absolute;
    inset: 0;
    opacity: 0;
    pointer-events: none;
    transition: opacity .55s ease;
}

.slide.active {
    opacity: 1;
    pointer-events: auto;
}

.slide--peach {
    background: radial-gradient(520px 300px at 82% 38%, rgba(255, 255, 255, .55), transparent 70%),
        linear-gradient(105deg, #FFF7EC, #FCE9D4 48%, #F5D5B6);
}

.slide--blush {
    background: radial-gradient(520px 300px at 82% 38%, rgba(255, 255, 255, .5), transparent 70%),
        linear-gradient(105deg, #FFF5F0, #FAE4DA 50%, #F2D0C3);
    color: #543B32;
}

.slide--blush p {
    color: #8B6E61;
}

.slide--upload {
    background: radial-gradient(520px 300px at 82% 38%, rgba(255, 255, 255, .5), transparent 70%),
        linear-gradient(105deg, #FFFBF0, #F9EED8 50%, #F1DDBB);
    color: #513A22;
}

.slide--upload p {
    color: #8C7354;
}

.slide-inner {
    display: flex;
    align-items: center;
    gap: 30px;
    height: 100%;
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 40px;
}

.hero-text {
    max-width: 560px;
}

.hero-text h1 {
    margin: 0;
    font-size: clamp(38px, 3.9vw, 62px);
    font-weight: 800;
    line-height: 1.08;
    letter-spacing: -1px;
}

.hero-text p {
    margin: 18px 0 0;
    font-size: clamp(14px, 1.1vw, 17px);
    color: #7B6C5C;
}

.hero-actions {
    display: flex;
    gap: 14px;
    margin-top: 28px;
}

.hero-actions .el-button + .el-button {
    margin-left: 0;
}

.hero-actions :deep(a) {
    text-decoration: none;
}

.hero-light {
    --el-button-bg-color: #fff;
    --el-button-hover-bg-color: #fff;
    --el-button-active-bg-color: #fff;
    --el-button-border-color: transparent;
    --el-button-hover-border-color: transparent;
    --el-button-text-color: #241F1A;
    --el-button-hover-text-color: #241F1A;
    box-shadow: 0 2px 12px rgba(90, 66, 40, .07);
}

.hero-media {
    display: flex;
    align-items: center;
    height: 100%;
    margin-left: auto;
}

.hero-media img,
.ph--hero {
    width: 310px;
    height: 310px;
    border-radius: 22px;
}

.hero-media img {
    display: block;
    object-fit: cover;
    box-shadow: 0 16px 36px rgba(90, 66, 40, .14);
}

.car-btn {
    position: absolute;
    top: 50%;
    z-index: 5;
    width: 40px;
    height: 40px;
    border: 0;
    background: rgba(255, 255, 255, .82);
    color: #3A342E;
    transform: translateY(-50%);
}

.car-btn:hover {
    background: #fff;
}

.car-prev {
    left: 20px;
}

.car-next {
    right: 20px;
}

.car-dots {
    position: absolute;
    bottom: 52px;
    left: 50%;
    z-index: 12;
    display: flex;
    gap: 8px;
    transform: translateX(-50%);
}

.car-dot {
    width: 8px;
    height: 8px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: rgba(36, 31, 26, .22);
    cursor: pointer;
    transition: width .25s, background .25s;
}

.car-dot.active {
    width: 22px;
    background: #1E1B18;
}

.panel {
    position: relative;
    z-index: 10;
    max-width: 1280px;
    margin: -26px auto 0;
    padding: 24px 34px 34px;
    background: #FBF7F1;
    border-radius: 26px;
    box-shadow: 0 18px 40px rgba(120, 95, 70, .08);
}

.tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-bottom: 18px;
}

.tabs-segmented {
    --el-segmented-bg-color: transparent;
    --el-segmented-padding: 0;
    --el-segmented-color: #4A423A;
    --el-segmented-item-selected-bg-color: #F3E4CB;
    --el-segmented-item-selected-color: #241F1A;
    --el-segmented-item-hover-bg-color: #F5EBDC;
    --el-segmented-item-hover-color: #241F1A;
    font-size: 15px;
}

.tabs-segmented :deep(.el-segmented__item) {
    padding: 9px 20px;
}

.tabs-segmented :deep(.el-segmented__item-selected) {
    border-radius: 999px;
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

    .hero-media img,
    .ph--hero {
        width: 300px;
        height: 270px;
    }
}

@media (max-width: 820px) {
    .hero {
        height: 320px;
    }

    .slide-inner {
        padding: 0 24px;
    }

    .hero-media {
        display: none;
    }

    .panel {
        margin: -20px 14px 0;
        padding: 18px 16px 24px;
        border-radius: 20px;
    }

    .dish-grid {
        gap: 12px;
    }
}

@media (max-width: 520px) {
    .dish-grid {
        grid-template-columns: 1fr;
    }

    .car-btn {
        display: none;
    }

    .tabs {
        overflow-x: auto;
        scrollbar-width: none;
    }

    .tabs-segmented {
        flex: 0 0 auto;
    }
}
</style>
