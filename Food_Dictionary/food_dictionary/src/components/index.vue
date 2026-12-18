<script setup>
/* ===================================================================
   一日食光 · 首页组件
   从根目录的静态版（index.html + app.js + style.css）迁移而来，
   迁移时把「查 DOM + innerHTML 拼字符串」换成了 Vue 的响应式写法：
   1) 轮播图：current 记录当前第几屏，自动播放用 setInterval，
      在 onMounted 里启动、onBeforeUnmount 里清理
   2) 口味切换：activeCategory 是一个 ref，菜品列表用 computed 过滤
   =================================================================== */
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { storeToRefs } from 'pinia'
import heroBanner from '../assets/hero-banner.jpg'
import DishCard from './DishCard.vue'
import DishTutorial from './DishTutorial.vue'
import EmojiIcon from './EmojiIcon.vue'
import { useDishStore } from '../stores/dish.js'
import { useDictionaryStore } from '../stores/dictionary.js'
import { useSettingsStore } from '../stores/settings.js'

/* 菜品数据来自 Pinia 的 dish store（内部用 Axios 拉取） */
const dishStore = useDishStore()
const dictStore = useDictionaryStore()
const settings = useSettingsStore()
const { dishes, loading, error } = storeToRefs(dishStore)

/* -------------------- 数据：口味分类 --------------------
   分类候选项来自动态字典（只显示已通过审核的） */
const categories = computed(() => dictStore.namesFor('categories'))

/* -------------------- 口味切换 -------------------- */
const activeCategory = ref('')
watch(
    categories,
    (list) => {
        if (!list.includes(activeCategory.value)) activeCategory.value = list[0] || ''
    },
    { immediate: true }
)

/* 当前分类下的菜品：数据一变，视图自动更新，不需要再手动 renderDishes() */
const filteredDishes = computed(() =>
    dishes.value.filter(d => d.cats.includes(activeCategory.value))
)

/* -------------------- 烹饪教学弹窗 --------------------
   点击菜品卡片 → 打开教学弹窗；DishTutorial 打开时会自动记一条浏览记录 */
const tutorialVisible = ref(false)
const activeDish = ref(null)

function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

/* -------------------- 轮播图 -------------------- */
const slideCount = 2
const current = ref(0)

let timer = null

function goTo(index) {
    current.value = (index + slideCount) % slideCount
}
function next() {
    goTo(current.value + 1)
}
function prev() {
    goTo(current.value - 1)
}

function startAuto() {
    stopAuto()
    timer = setInterval(next, 5000) // 5 秒自动切换轮播图
}
function stopAuto() {
    if (timer) clearInterval(timer)
    timer = null
}

/* 组件挂载后再开定时器，卸载时一定要清掉，否则会内存泄漏。
   同时通过 Pinia 的 action 用 Axios 拉取菜品数据（store 有缓存，不会重复请求） */
onMounted(() => {
    startAuto()
    dishStore.fetchDishes(true)
})
onBeforeUnmount(stopAuto)
</script>

<template>
    <!-- 顶栏和底部文案都在 Home.vue 布局里，这里只写首页自己的内容。
         外面这层 div 是必需的：<Transition> 只能动画「单个根元素」的组件 -->
    <div class="home-index">

        <!-- ================= 轮播图 ================= -->
        <section class="hero" id="hero" @mouseenter="stopAuto" @mouseleave="startAuto">
            <div class="slides">

                <!-- 第 1 屏：左边文案 + 右边餐盘图 -->
                <article class="slide slide--peach" :class="{ 'is-active': current === 0 }">
                    <div class="slide-inner">
                        <div class="hero-text">
                            <h1>{{ settings.slogan || '今天吃什么？' }}</h1>
                            <p>根据口味、忌口和时间，找到适合你的那一餐</p>
                            <div class="hero-actions">
                                <el-button tag="router-link" to="/home/recommend" round size="large"
                                    color="#1E1B18">去推荐</el-button>
                                <el-button tag="router-link" to="/home/all" round size="large"
                                    class="hero-light">浏览全部餐食</el-button>
                            </div>
                        </div>

                        <div class="hero-media">
                            <!-- 首屏这张想要换成自己的图，把下面这段 .ph--hero 换成
                                 <img :src="你的图片" alt="今日推荐餐盘" /> 即可（建议 1:1 方图） -->
                            <div class="ph ph--hero">
                                <EmojiIcon class="ph-emoji" name="🍱" :size="56" />
                                <span class="ph-text">餐盘大图占位</span>
                            </div>
                        </div>
                    </div>
                </article>

                <!-- 第 2 屏：同一套布局，换成清爽的绿色主题 -->
                <article class="slide slide--mint" :class="{ 'is-active': current === 1 }">
                    <div class="slide-inner">
                        <div class="hero-text">
                            <h1>一日三餐，清爽一点</h1>
                            <p>高蛋白、少油少盐，三十分钟就能端上桌</p>
                            <div class="hero-actions">
                                <el-button tag="router-link" to="/home/all" round size="large"
                                    type="primary">看看本周菜单</el-button>
                                <el-button tag="router-link" to="/home/recommend" round size="large"
                                    class="hero-light">按口味筛选</el-button>
                            </div>
                        </div>

                        <div class="hero-media">
                            <!-- 原图是 16:9、左侧自带标题文字，所以这里只取右边那块餐盘：
                                 图片按高度铺满、右对齐，左边多出来的部分被裁掉 -->
                            <img :src="heroBanner" alt="高蛋白轻食餐盘" />
                        </div>
                    </div>
                </article>

            </div>

            <!-- 左右切换按钮：el-button，位置和圆形外观由 .car-btn 那套 CSS 保持原样 -->
            <el-button class="car-btn car-prev" circle size="large" aria-label="上一张" @click="prev">‹</el-button>
            <el-button class="car-btn car-next" circle size="large" aria-label="下一张" @click="next">›</el-button>

            <!-- 小圆点由 slides 数量生成，点一下就跳到对应那一屏 -->
            <div class="car-dots">
                <button v-for="i in slideCount" :key="i" class="car-dot" :class="{ 'is-active': current === i - 1 }"
                    type="button" :aria-label="`第 ${i} 张`" @click="goTo(i - 1)"></button>
            </div>
        </section>

        <!-- ================= 口味切换 + 菜品列表 ================= -->
        <main class="panel" id="taste" v-loading="loading" element-loading-text="正在加载菜品数据…"
            element-loading-background="rgba(251, 247, 241, .72)">
            <!-- 口味分类：el-segmented（分段控制器），样式用 CSS 变量改成原来的圆角胶囊 -->
            <div class="tabs" id="tabs">
                <el-segmented v-model="activeCategory" :options="categories" class="tabs-segmented" />
            </div>

            <!-- 数据加载失败时的提示 + 重试 -->
            <div v-if="error" class="load-error">
                <span>{{ error }}</span>
                <el-button type="primary" round @click="dishStore.fetchDishes(true)">重新加载</el-button>
            </div>

            <div v-if="!error && filteredDishes.length" class="dish-grid" id="dish-grid">
                <DishCard v-for="d in filteredDishes" :key="d.id || d.name" :dish="d" clickable
                    @click="openTutorial(d)" />
            </div>

            <el-empty v-else-if="!error && !loading" :image-size="80" description="这个分类下还没有菜品哦～" />
        </main>

        <!-- 烹饪教学弹窗：首页卡片也能点开看做法 -->
        <DishTutorial v-model="tutorialVisible" :dish="activeDish" />
    </div>
</template>

<style scoped>
/* ===================================================================
   一日食光 · 首页样式
   结构：hero(轮播) → panel(tabs + 菜品)
   顶栏 / 底部文案 / 通用按钮 / 全局基础样式都在 src/style.css 里
   =================================================================== */

/* =================== 轮播图 =================== */
.hero {
    position: relative;
    height: clamp(310px, 22.5vw, 400px);
    overflow: hidden;
}

.slide {
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity .55s ease;
    pointer-events: none;
}

.slide.is-active {
    opacity: 1;
    pointer-events: auto;
}

.slide--peach {
    background: linear-gradient(100deg, #FCEBD8 0%, #F9E3CB 45%, #F6DBBF 100%);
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

/* el-button 相邻时默认有 12px 左边距，这里用 gap 控制间距 */
.hero-actions .el-button + .el-button {
    margin-left: 0;
}

/* 「白色浅底」按钮：用 Element Plus 的按钮变量改成原来的无边框 + 柔和阴影 */
.hero-light {
    --el-button-bg-color: #fff;
    --el-button-hover-bg-color: #fff;
    --el-button-active-bg-color: #fff;
    --el-button-border-color: transparent;
    --el-button-hover-border-color: transparent;
    --el-button-active-border-color: transparent;
    --el-button-text-color: #241F1A;
    --el-button-hover-text-color: #241F1A;
    box-shadow: 0 2px 12px rgba(90, 66, 40, .07);
}

.hero-light:hover {
    box-shadow: 0 6px 18px rgba(90, 66, 40, .12);
}

.hero-media {
    display: flex;
    align-items: center;
    height: 100%;
    margin-left: auto;
}

/* 首屏大图：统一做成圆角卡片，和左边文案对齐 */
.hero-media img {
    display: block;
    width: 310px;
    height: 310px;
    object-fit: cover;
    border-radius: 22px;
}

/* 第 2 屏：绿色主题（图片只取餐盘那一块） */
.slide--mint {
    background: linear-gradient(100deg, #EEF5E8 0%, #E3EFD9 50%, #D9EACE 100%);
}

.slide--mint .hero-text h1 {
    color: #2C5733;
}

.slide--mint .hero-text p {
    color: #62745A;
}

/* 图片 16:9，卡片偏竖，于是按高度铺满、往右对齐，
   左边那一截刚好被裁掉 —— 遗留在图里的标题文字就不会露出来 */
.slide--mint .hero-media img {
    object-position: 100% 50%;
}

/* 整屏铺满的图片（如果某一屏想直接用整张图，套这个类） */
.slide-cover {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 45%;
    display: block;
}

/* 左右切换按钮 */
.car-btn {
    position: absolute;
    top: 50%;
    z-index: 5;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    padding-bottom: 3px;
    border: 0;
    border-radius: 50%;
    background: rgba(255, 255, 255, .82);
    color: #3A342E;
    font-size: 24px;
    line-height: 1;
    cursor: pointer;
    transform: translateY(-50%);
    transition: background .2s ease;
}

.car-btn:hover {
    background: #fff;
}

/* 两个 el-button 相邻时 Element Plus 会加左边距，这里不要 */
.car-btn + .car-btn {
    margin-left: 0;
}

.car-prev {
    left: 20px;
}

.car-next {
    right: 20px;
}

/* 底部小圆点 */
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
    transition: width .25s ease, background .25s ease;
}

.car-dot.is-active {
    width: 22px;
    background: #1E1B18;
}

/* =================== 菜品面板 =================== */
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

/* 口味分类用 el-segmented：用它的 CSS 变量改成「透明底 + 蜜桃色选中胶囊」 */
.tabs-segmented {
    --el-segmented-bg-color: transparent;
    --el-segmented-padding: 0;
    --el-segmented-color: #4A423A;
    --el-segmented-item-selected-bg-color: #F3E4CB;
    --el-segmented-item-selected-color: #241F1A;
    --el-segmented-item-hover-bg-color: #F5EBDC;
    --el-segmented-item-hover-color: #241F1A;
    --el-segmented-item-active-bg-color: #F5EBDC;
    font-size: 15px;
}

.tabs-segmented :deep(.el-segmented__item) {
    padding: 9px 20px;
}

.tabs-segmented :deep(.el-segmented__item-selected) {
    border-radius: 999px;
}

.tabs-segmented :deep(.el-segmented__item.is-selected .el-segmented__item-label) {
    font-weight: 600;
}

/* 4 列卡片 */
.dish-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 18px;
}

/* =================== 响应式 =================== */
@media (max-width: 1440px) {

    /* 窄一点的屏幕上，给左右切换按钮留出位置，别压到标题 */
    .slide-inner {
        padding: 0 84px;
    }
}

@media (max-width: 1080px) {
    .dish-grid {
        grid-template-columns: repeat(2, 1fr);
    }

    .ph--hero {
        width: 300px;
        height: 270px;
        margin-right: 0;
    }

    .hero-media img {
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
        grid-template-columns: 1fr 1fr;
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

    /* 手机窄屏下 6 个分类排不下，el-segmented 又不能换行，
       于是让它在面板里横向滑动（隐藏滚动条） */
    .tabs {
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
    }

    .tabs::-webkit-scrollbar {
        display: none;
    }

    .tabs-segmented {
        flex: 0 0 auto;
    }
}
</style>
