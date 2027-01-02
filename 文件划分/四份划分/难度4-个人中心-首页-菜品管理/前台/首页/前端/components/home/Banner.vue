<!-- [文件说明] 首页轮播图：三张宣传页、自动切换和左右控制 -->

<template>
    <section class="hero" @mouseenter="stopAuto" @mouseleave="startAuto">
        <article v-for="(s, index) in slides" :key="s.theme" class="slide" :class="[`slide--${s.theme}`, { active: current === index }]">
            <div class="slide-watermark" aria-hidden="true">FOOD ARCHIVE</div>
            <div class="slide-inner">
                <div class="hero-text">
                    <span class="hero-kicker">{{ s.kicker }}</span>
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
            <SvgChevronLeft />
        </el-button>
        <el-button class="car-btn car-next" circle size="large" aria-label="下一张" @click="goTo(current + 1)">
            <SvgChevronRight />
        </el-button>

        <span class="hero-spark spark-one" aria-hidden="true"></span>
        <span class="hero-spark spark-two" aria-hidden="true"></span>

        <div class="car-dots">
            <span class="car-count">{{ twoDigit(current + 1) }} / {{ twoDigit(slideCount) }}</span>
            <button v-for="i in slideCount" :key="i" class="car-dot" :class="{ active: current === i - 1 }"
                type="button" :aria-label="`第 ${i} 张`" @click="goTo(i - 1)"></button>
        </div>
    </section>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import SvgChevronLeft from './Svg_ChevronLeft.vue'
import SvgChevronRight from './Svg_ChevronRight.vue'

const props = defineProps({
    // 菜品列表，用于随机挑选轮播图中的菜品
    dishes: { type: Array, default: () => [] }
})

// 轮播图总页数
const slideCount = 3
// 当前轮播下标
const current = ref(0)
// 轮播页码补零
const twoDigit = (value) => String(value).padStart(2, '0')
// 轮播使用的菜品
const heroDishes = ref([])

// 轮播页配置
const slides = computed(() => [
    {
        theme: 'peach',
        kicker: 'PICK YOUR MENU',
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
        kicker: 'FRESH & LIGHT',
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
        kicker: 'SHARE A RECIPE',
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

// 从菜品中随机挑选轮播菜品
function pickHeroDishes() {
    // 第一步：复制一份菜品数组，避免打乱 store 里的原始顺序
    const shuffledDishes = props.dishes.slice()

    // 第二步：从后往前遍历，每次和前面的随机位置交换，完成洗牌
    for (let index = shuffledDishes.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1))
        const tempDish = shuffledDishes[index]
        shuffledDishes[index] = shuffledDishes[randomIndex]
        shuffledDishes[randomIndex] = tempDish
    }

    // 第三步：按洗牌后的顺序挑选，同名菜品只取一次，最多取三道
    const pickedDishes = []
    for (const dish of shuffledDishes) {
        if (pickedDishes.length >= slideCount) break
        const alreadyPicked = pickedDishes.some((pickedDish) => pickedDish.name === dish.name)
        if (!alreadyPicked) pickedDishes.push(dish)
    }

    // 第四步：如果去重后不够三道，再按顺序循环补菜，保证每个轮播页都有图
    let fallbackIndex = pickedDishes.length
    while (pickedDishes.length < slideCount && shuffledDishes.length > 0) {
        pickedDishes.push(shuffledDishes[fallbackIndex % shuffledDishes.length])
        fallbackIndex += 1
    }

    heroDishes.value = pickedDishes
}

// 菜品数据变化后重新挑选轮播菜品
watch(() => props.dishes, pickHeroDishes, { immediate: true })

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

onMounted(startAuto)
onBeforeUnmount(stopAuto)
</script>

<style scoped>
.hero {
    position: relative;
    height: clamp(310px, 22.5vw, 400px);
    overflow: hidden;
    isolation: isolate;
    background: #EAF9FF;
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

/* 点阵纸纹 + 右上角虚线圆环，所有轮播页共用 */
.slide::before,
.slide::after {
    content: '';
    position: absolute;
    z-index: 0;
    pointer-events: none;
}

.slide::before {
    inset: 0;
    background-image:
        radial-gradient(rgba(255, 255, 255, .78) 1.5px, transparent 1.5px),
        linear-gradient(115deg, transparent 0 58%, rgba(255, 255, 255, .26) 58% 70%, transparent 70% 100%);
    background-size: 28px 28px, 100% 100%;
    opacity: .62;
}

.slide::after {
    top: -152px;
    right: -128px;
    width: 390px;
    height: 390px;
    border: 34px dashed rgba(47, 127, 255, .20);
    border-radius: 50%;
    box-shadow: inset 0 0 0 26px rgba(255, 255, 255, .18);
}

.slide-watermark {
    position: absolute;
    top: 50%;
    right: 18px;
    z-index: 1;
    color: transparent;
    -webkit-text-stroke: 1.5px rgba(20, 54, 95, .12);
    font-family: "Arial Black", "Segoe UI Black", Impact, var(--arc-font), sans-serif;
    font-size: clamp(64px, 8vw, 130px);
    font-weight: 900;
    letter-spacing: 2px;
    line-height: 1;
    white-space: nowrap;
    transform: translateY(-50%) skewX(-8deg);
    pointer-events: none;
    user-select: none;
}

.slide--peach {
    background: radial-gradient(520px 300px at 83% 38%, rgba(255, 255, 255, .72), transparent 70%),
        linear-gradient(110deg, #EFFCFF 0%, #C6F2FF 48%, #E8FAFF 100%);
}

.slide--blush {
    background: radial-gradient(520px 300px at 82% 36%, rgba(255, 255, 255, .76), transparent 70%),
        linear-gradient(108deg, #FFFDF7 0%, #DDF7FF 50%, #BDEEFF 100%);
}

.slide--upload {
    background: radial-gradient(520px 300px at 84% 36%, rgba(255, 255, 255, .8), transparent 70%),
        linear-gradient(108deg, #F8FDFF 0%, #D5F5FF 50%, #FFF0A8 100%);
}

.slide-inner {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 30px;
    height: 100%;
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 40px;
}

.hero-text {
    position: relative;
    z-index: 2;
    max-width: 560px;
}

.hero-kicker {
    display: inline-block;
    margin-bottom: 14px;
    padding: 5px 13px;
    border-radius: 4px;
    background: linear-gradient(135deg, var(--arc-sky), var(--arc-blue));
    color: #fff;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 1.6px;
    line-height: 1.4;
    transform: skewX(-7deg);
    box-shadow: 3px 3px 0 rgba(255, 224, 102, .95);
}

.hero-text h1 {
    margin: 0;
    font-size: clamp(38px, 3.9vw, 62px);
    font-weight: 900;
    line-height: 1.08;
    letter-spacing: -1.2px;
    color: var(--arc-ink);
    text-shadow: 4px 4px 0 rgba(82, 202, 255, .34);
}

.hero-text p {
    margin: 18px 0 0;
    font-size: clamp(14px, 1.1vw, 17px);
    line-height: 1.7;
    color: var(--arc-text-regular);
}

.hero-actions {
    display: flex;
    gap: 14px;
    margin-top: 26px;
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
    --el-button-border-color: rgba(22, 54, 95, .16);
    --el-button-hover-border-color: var(--arc-line-strong);
    --el-button-text-color: var(--arc-ink);
    --el-button-hover-text-color: var(--arc-ink);
    border: 1px solid rgba(22, 54, 95, .16);
    color: var(--arc-ink);
    box-shadow: 4px 4px 0 rgba(25, 83, 145, .14);
}

.hero-media {
    position: relative;
    align-self: center;
    display: flex;
    align-items: center;
    margin-left: auto;
}

.hero-media::before {
    content: '';
    position: absolute;
    top: -12px;
    left: 50%;
    z-index: 3;
    width: 118px;
    height: 24px;
    border: 1px solid rgba(22, 54, 95, .12);
    background: rgba(116, 218, 255, .78);
    box-shadow: 0 3px 8px rgba(22, 54, 95, .10);
    transform: translateX(-50%) rotate(-3deg);
    pointer-events: none;
}

.hero-media::after {
    content: '';
    position: absolute;
    inset: 18px -8px -18px 8px;
    z-index: 0;
    border: 1px solid rgba(22, 54, 95, .12);
    border-radius: 12px;
    background: linear-gradient(135deg, rgba(255, 224, 102, .72), rgba(68, 217, 255, .38));
    transform: rotate(5deg);
    pointer-events: none;
}

.hero-media img,
.ph--hero {
    width: 310px;
    height: 310px;
    border-radius: 8px;
}

.hero-media img {
    position: relative;
    z-index: 1;
    display: block;
    object-fit: cover;
    border: 7px solid var(--arc-paper);
    background: #fff;
    box-shadow: 8px 8px 0 rgba(25, 83, 145, .16), 0 20px 36px rgba(30, 98, 164, .18);
    transform: rotate(2deg);
}

.hero-spark {
    position: absolute;
    z-index: 3;
    width: 26px;
    height: 26px;
    background: var(--arc-yellow);
    clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
    filter: drop-shadow(2px 2px 0 rgba(20, 54, 95, .22));
    animation: heroSpark 4.6s ease-in-out infinite;
    pointer-events: none;
}

.spark-one {
    top: 18%;
    left: 47%;
}

.spark-two {
    right: 33%;
    bottom: 17%;
    width: 16px;
    height: 16px;
    background: var(--arc-sky);
    animation-delay: -1.8s;
}

@keyframes heroSpark {

    0%,
    100% {
        transform: translateY(0) rotate(0deg) scale(.92);
    }

    50% {
        transform: translateY(-9px) rotate(16deg) scale(1.08);
    }
}

.car-btn {
    position: absolute;
    top: 50%;
    z-index: 5;
    width: 40px;
    height: 40px;
    border: 1px solid var(--arc-line);
    background: var(--arc-paper);
    color: var(--arc-blue-deep);
    box-shadow: 3px 3px 0 rgba(25, 83, 145, .14);
    transform: translateY(-50%);
}

.car-btn:hover {
    background: #fff;
    color: var(--arc-blue);
    border-color: var(--arc-line-strong);
}

.car-prev {
    left: 20px;
}

.car-next {
    right: 20px;
}

.car-dots {
    position: absolute;
    bottom: 48px;
    left: 50%;
    z-index: 12;
    display: flex;
    align-items: center;
    gap: 8px;
    transform: translateX(-50%);
}

.car-count {
    padding: 3px 7px;
    border: 1px solid var(--arc-line);
    border-radius: 4px;
    background: rgba(255, 253, 247, .74);
    color: var(--arc-blue-deep);
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 1px;
    line-height: 1.2;
    transform: skewX(-7deg);
}

.car-dot {
    width: 8px;
    height: 8px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: rgba(20, 54, 95, .24);
    cursor: pointer;
    transition: width .25s, background .25s;
}

.car-dot.active {
    width: 22px;
    background: linear-gradient(90deg, var(--arc-sky), var(--arc-blue));
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .16);
}

@media (max-width: 1330px) {
    .car-btn {
        width: 34px;
        height: 34px;
    }

    .car-prev {
        left: 4px;
    }

    .car-next {
        right: 4px;
    }
}

@media (max-width: 1200px) {
    .hero-spark {
        display: none;
    }
}

@media (max-width: 1080px) {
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
        position: absolute;
        top: 10px;
        right: 16px;
        z-index: 1;
        display: block;
        width: clamp(64px, 18vw, 90px);
        height: auto;
        margin: 0;
    }

    .hero-media img {
        width: 100%;
        height: auto;
        aspect-ratio: 1;
        object-fit: cover;
        border: 4px solid var(--arc-paper);
        border-radius: 8px;
        box-shadow: 5px 5px 0 rgba(25, 83, 145, .16), 0 12px 22px rgba(30, 98, 164, .18);
        transform: rotate(3deg);
    }

    .hero-media::before,
    .hero-media::after {
        display: none;
    }

    .car-btn {
        display: none;
    }

    .hero-text h1 {
        font-size: clamp(32px, 8vw, 46px);
    }

    .slide::after {
        right: -190px;
    }

    .slide-watermark {
        display: none;
    }

    .car-dots {
        bottom: 46px;
    }
}

@media (max-width: 520px) {
    .car-btn {
        display: none;
    }

    .hero {
        height: 330px;
    }

    .slide-inner {
        padding: 0 20px;
    }

    .hero-kicker {
        margin-bottom: 11px;
        font-size: 10px;
    }

    .hero-text p {
        margin-top: 12px;
        font-size: 13.5px;
    }

    .hero-actions {
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 20px;
    }

    .car-dots {
        bottom: 44px;
    }
}

/* 宽屏下让主菜图更有存在感，接近游戏主界面的主视觉比例 */
@media (min-width: 1700px) {
    .hero {
        height: 460px;
    }

    .hero-media img,
    .ph--hero {
        width: 360px;
        height: 360px;
    }

    .hero-media::before {
        width: 138px;
        height: 26px;
    }
}
</style>
