<!-- [文件说明] 登录、注册、忘记密码共用的口风格背景和纸张卡片切换 -->

<template>
    <div class="auth-page">
        <!-- 背景图图标：蓝白天空、圆环、斜纹和矢量食物 -->
        <div class="arc-bg" aria-hidden="true">
            <div class="arc-grid"></div>
            <div class="arc-band band-one"></div>
            <div class="arc-band band-two"></div>
            <div class="arc-halo halo-one"></div>
            <div class="arc-halo halo-two"></div>

            <!-- 左上角logo -->
            <div class="arc-label">
                <b>FOOD ARCHIVE</b>
                <span>一日食光 · MENU</span>
            </div>

            <!-- 拉面 -->
            <SvgRamen />

            <!-- 汉堡 -->
            <SvgBurger />

            <!-- 小番茄 -->
            <SvgTomato />

            <!-- 小星星 -->
            <SvgStar />
        </div>

        <!-- 卡片翻页 -->
        <div class="card-stack" :class="{ animating }">
            <div v-for="card in cards" :key="card.path" class="card-slot" :class="cardState(card.path)"
                :inert="animating || cardState(card.path) !== 'front'" :aria-hidden="cardState(card.path) !== 'front'">
                <component :is="card.component" />
            </div>
        </div>

    </div>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Login from './Login.vue'
import Register from './Register.vue'
import Forgot from './Forgot.vue'
import SvgRamen from './Svg_Ramen.vue'
import SvgBurger from './Svg_Burger.vue'
import SvgTomato from './Svg_Tomato.vue'
import SvgStar from './Svg_Star.vue'

const route = useRoute()

// 三张卡片固定按 登录 → 注册 → 忘记密码 循环
const cards = [
    { path: '/login', component: Login },
    { path: '/register', component: Register },
    { path: '/forgot', component: Forgot }
]
const cycle = cards.map((card) => card.path)
const isAuthPage = (path) => cycle.includes(path)

// 排成 [最前面, 右后方, 左后方]
function buildStack(frontPath) {
    const index = Math.max(0, cycle.indexOf(frontPath))
    return [cycle[index], cycle[(index + 1) % 3], cycle[(index + 2) % 3]]
}

const stack = ref(buildStack(isAuthPage(route.path) ? route.path : '/login'))
// 正在向右滑出的卡片
const leavingPath = ref('')
const animating = ref(false)

let swapTimer = null
let doneTimer = null

function clearTimers() {
    clearTimeout(swapTimer)
    clearTimeout(doneTimer)
    swapTimer = null
    doneTimer = null
}

// 逻辑和示例一致：前面的卡片向右滑出，0.5 秒后重新排成新的环形顺序
watch(
    () => route.path,
    (to) => {
        if (!isAuthPage(to)) return
        clearTimers()

        // 动画中途又被切换时，直接显示最新的页面，避免状态错乱
        if (animating.value) {
            stack.value = buildStack(to)
            leavingPath.value = ''
            animating.value = false
            return
        }

        leavingPath.value = stack.value[0]
        animating.value = true

        swapTimer = setTimeout(() => {
            stack.value = buildStack(to)
            leavingPath.value = ''
            swapTimer = null
            doneTimer = setTimeout(() => {
                animating.value = false
                doneTimer = null
            }, 500)
        }, 500)
    }
)

onBeforeUnmount(clearTimers)

// 当前卡片的位置：前面、右后方、左后方或滑出
function cardState(path) {
    if (path === leavingPath.value) return 'slide-out'
    const index = stack.value.indexOf(path)
    if (index === 0) return 'front'
    if (index === 1) return 'right'
    return 'left'
}
</script>

<style scoped>
.auth-page {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 100vh;
    padding: 24px;
    overflow: hidden;
    background:
        radial-gradient(900px 520px at 12% 8%, rgba(255, 255, 255, .95), transparent 68%),
        radial-gradient(700px 500px at 90% 88%, rgba(255, 255, 255, .8), transparent 70%),
        linear-gradient(150deg, #c9f0ff 0%, #effbff 36%, #d9f4ff 64%, #f8fdff 100%);
}

/* ===== 背景装饰 ===== */
.arc-bg {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
}

.arc-grid {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(255, 255, 255, .85) 0 2px, transparent 2px);
    background-size: 88px 88px;
    opacity: .6;
}

.arc-band {
    position: absolute;
    height: 170px;
    width: 130%;
    left: -15%;
    background: rgba(255, 255, 255, .3);
    transform: rotate(-13deg);
}

.band-one {
    top: 10%;
}

.band-two {
    bottom: 8%;
    height: 120px;
    background: rgba(72, 190, 255, .13);
}

.arc-halo {
    position: absolute;
    border-radius: 50%;
    animation: haloDrift 12s ease-in-out infinite alternate;
}

.halo-one {
    width: 620px;
    height: 620px;
    top: -250px;
    left: -200px;
    border: 20px dashed rgba(47, 157, 255, .2);
}

.halo-two {
    width: 480px;
    height: 480px;
    right: -170px;
    bottom: -190px;
    border: 18px solid rgba(255, 216, 78, .28);
    box-shadow: inset 0 0 0 22px rgba(255, 255, 255, .18);
}

.arc-label {
    position: absolute;
    top: 28px;
    left: 32px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 18px 10px 16px;
    background: rgba(255, 255, 255, .86);
    border-left: 6px solid #2f8fff;
    border-radius: 4px 14px 14px 4px;
    box-shadow: 5px 5px 0 rgba(20, 67, 122, .12);
    transform: skewX(-7deg);
}

.arc-label b {
    font-size: 15px;
    letter-spacing: 1px;
    color: #14365f;
}

.arc-label span {
    font-size: 11px;
    letter-spacing: 1px;
    color: #4f7ea8;
}

.food-art {
    position: absolute;
    filter: drop-shadow(0 18px 22px rgba(24, 92, 160, .16));
    transform-origin: center;
}

.ramen {
    width: clamp(260px, 30vw, 430px);
    left: clamp(-90px, 1vw, 24px);
    bottom: -46px;
    animation: foodFloat 7s ease-in-out infinite;
}

.burger {
    width: clamp(240px, 27vw, 390px);
    right: clamp(-80px, 1vw, 20px);
    top: 5%;
    animation: foodFloat 8s ease-in-out infinite reverse;
}

.tomato {
    width: clamp(58px, 6vw, 86px);
    left: 15%;
    top: 13%;
    animation: foodFloat 5s ease-in-out infinite;
}

.star {
    width: clamp(44px, 5vw, 70px);
    right: 17%;
    bottom: 9%;
    animation: foodFloat 4.5s ease-in-out infinite reverse;
}

/* ===== 卡片堆叠 ===== */
.card-stack {
    --card-height: 700px;
    position: relative;
    z-index: 2;
    display: grid;
    place-items: center;
    width: 100%;
    max-width: 440px;
}

.card-slot {
    position: relative;
    grid-area: 1 / 1;
    width: 100%;
    height: var(--card-height);
    transform-origin: center center;
    transition: transform .5s ease, opacity .4s ease;
    will-change: transform;
}

/* 卡片纸张底色 */
.card-slot::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 2;
    border-radius: 6px;
    background-color: #fffdf7;
    background-image:
        radial-gradient(rgba(22, 54, 95, .035) 1px, transparent 1px),
        linear-gradient(180deg, rgba(255, 255, 255, .55), rgba(255, 255, 255, 0));
    background-size: 14px 14px, 100% 100%;
    box-shadow: inset 0 0 0 1px rgba(22, 54, 95, .12);
    opacity: 0;
    transition: opacity .2s ease;
    pointer-events: none;
}

/* 纸张顶部的蓝色胶带 */
.card-slot::before {
    content: '';
    position: absolute;
    top: -12px;
    left: 50%;
    z-index: 6;
    width: 118px;
    height: 24px;
    background: rgba(116, 218, 255, .78);
    border: 1px solid rgba(22, 54, 95, .12);
    box-shadow: 0 3px 8px rgba(22, 54, 95, .1);
    opacity: 0;
    transform: translateX(-50%) rotate(-2deg);
    pointer-events: none;
    transition: opacity .25s ease;
}

.card-slot.front::before {
    opacity: 1;
}

.card-slot.right::after,
.card-slot.left::after {
    opacity: 1;
}

/* 纸张卡片本体 */
.card-stack .card-slot :deep(.el-card) {
    --el-card-bg-color: #fffdf7;
    --el-card-border-color: rgba(22, 54, 95, .16);
    --el-card-border-radius: 6px;
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    color: #173d6b;
    background-color: #fffdf7;
    background-image:
        radial-gradient(rgba(22, 54, 95, .035) 1px, transparent 1px),
        linear-gradient(180deg, rgba(255, 255, 255, .65), rgba(255, 255, 255, .1));
    background-size: 14px 14px, 100% 100%;
    border: 1px solid rgba(22, 54, 95, .16);
    box-shadow: 10px 12px 0 rgba(25, 83, 145, .16), 0 26px 52px rgba(30, 98, 164, .2);
}

.card-slot :deep(.el-card__body) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow-y: auto;
}

/* 最前面：放正 */
.card-slot.front {
    z-index: 3;
    transform: rotate(0deg) translateX(0);
    pointer-events: auto;
}

/* 右后方：向右倾斜 10 度 */
.card-slot.right {
    z-index: 2;
    transform: rotate(10deg) translateX(0);
    pointer-events: none;
}

/* 第三张卡片隐藏，轮到它时再移到后面 */
.card-slot.left {
    z-index: 1;
    opacity: 0;
    transform: rotate(-10deg) translateX(0);
    pointer-events: none;
}

/* 前面的卡片向右滑出 */
.card-slot.slide-out {
    z-index: 4;
    transform: translateX(120%);
    pointer-events: none;
}

.card-stack.animating .card-slot {
    pointer-events: none;
}

/* ===== 卡片内部统一成口风格 ===== */
.card-stack .card-slot :deep(.logo-mark) {
    width: 32px;
    height: 32px;
    border: 2px solid #173d6b;
    border-radius: 9px 9px 9px 2px;
    background: linear-gradient(135deg, #50ddff 0%, #2d82ff 100%);
    box-shadow: 4px 4px 0 #ffe066;
}

.card-stack .card-slot :deep(.logo-mark::after) {
    inset: 8px;
    background: #fffdf7;
    border-radius: 50%;
    box-shadow: inset 0 0 0 3px #b9efff;
}

.card-stack .card-slot :deep(.login-brand),
.card-stack .card-slot :deep(.auth-brand) {
    color: #14365f;
    font-weight: 800;
    letter-spacing: 1px;
}

.card-stack .card-slot :deep(.login-title),
.card-stack .card-slot :deep(.auth-title) {
    color: #14365f;
    font-weight: 800;
    letter-spacing: .5px;
    text-shadow: 3px 3px 0 rgba(82, 202, 255, .34);
}

.card-stack .card-slot :deep(.login-sub),
.card-stack .card-slot :deep(.auth-sub) {
    color: #587ca4;
}

.card-stack .card-slot :deep(.el-form-item__label) {
    color: #365f8b;
    font-weight: 600;
}

.card-stack .card-slot :deep(.el-input__wrapper),
.card-stack .card-slot :deep(.el-select__wrapper) {
    background: #ffffff;
    border-radius: 8px;
    box-shadow: 0 0 0 1px #c7e8ff inset;
    transition: box-shadow .2s ease, background .2s ease;
}

.card-stack .card-slot :deep(.el-input__wrapper:hover),
.card-stack .card-slot :deep(.el-select__wrapper:hover) {
    box-shadow: 0 0 0 1px #82ceff inset;
}

.card-stack .card-slot :deep(.el-input__wrapper.is-focus),
.card-stack .card-slot :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 2px #35b8ff inset, 0 0 0 4px rgba(53, 184, 255, .16);
}

.card-stack .card-slot :deep(.el-input__inner) {
    color: #173d6b;
}

.card-stack .card-slot :deep(.el-input__inner::placeholder) {
    color: #91b4d4;
}

.card-stack .card-slot :deep(.el-textarea__inner) {
    color: #173d6b;
    background: #ffffff;
    border-radius: 8px;
    box-shadow: 0 0 0 1px #c7e8ff inset;
}

/* 主按钮：蓝青渐变 + 硬边阴影 */
.card-stack .card-slot :deep(.login-submit),
.card-stack .card-slot :deep(.auth-submit) {
    border: 0;
    border-radius: 10px;
    background: linear-gradient(135deg, #44d9ff 0%, #2f7fff 100%);
    color: #ffffff;
    font-weight: 800;
    letter-spacing: 2px;
    box-shadow: 4px 4px 0 rgba(17, 59, 112, .22);
}

.card-stack .card-slot :deep(.login-submit:hover),
.card-stack .card-slot :deep(.auth-submit:hover) {
    filter: brightness(1.05);
    transform: translate(-1px, -1px);
    box-shadow: 5px 5px 0 rgba(17, 59, 112, .22);
}

.card-stack .card-slot :deep(.back-btn) {
    border-radius: 10px;
    border-color: #b9dcff;
    color: #2268c4;
    background: #ffffff;
}

.card-stack .card-slot :deep(.login-link),
.card-stack .card-slot :deep(.link-item) {
    color: #1d6fd1;
    font-weight: 600;
}

.card-stack .card-slot :deep(.login-link:hover),
.card-stack .card-slot :deep(.link-item:hover) {
    color: #0d4f9e;
}

.card-stack .card-slot :deep(.login-links),
.card-stack .card-slot :deep(.auth-links) {
    color: #7c9bbd;
}

.card-stack .card-slot :deep(.login-link-dot),
.card-stack .card-slot :deep(.link-dot) {
    color: #9fc9ed;
}

.card-stack .card-slot :deep(.question-box) {
    background: #eaf8ff;
    border: 1px solid #b9dcff;
    box-shadow: 3px 3px 0 rgba(25, 83, 145, .08);
}

.card-stack .card-slot :deep(.question-row) {
    color: #2f5c88;
}

.card-stack .card-slot :deep(.question-label) {
    color: #6f98bd;
}

.card-stack .card-slot :deep(.question-tip) {
    color: #7f9fbe;
}

.card-stack .card-slot :deep(.step-item) {
    color: #9ab7d4;
}

.card-stack .card-slot :deep(.step-item.is-active) {
    color: #1b78e6;
}

.card-stack .card-slot :deep(.step-line) {
    background: #c8e5fb;
}

/* ===== 动画 ===== */
@keyframes foodFloat {

    0%,
    100% {
        transform: translateY(0) rotate(-2deg);
    }

    50% {
        transform: translateY(-14px) rotate(2deg);
    }
}

@keyframes haloDrift {
    0% {
        transform: translate3d(0, 0, 0) rotate(0deg);
    }

    100% {
        transform: translate3d(18px, -14px, 0) rotate(24deg);
    }
}

/* 窄屏下注册表单改为单列，卡片统一加高，保持三张一样大 */
@media (max-width: 520px) {
    .card-stack {
        --card-height: 820px;
    }
}

@media (max-width: 1000px) {
    .arc-label {
        top: 16px;
        left: 16px;
        transform: scale(.9) skewX(-7deg);
        transform-origin: top left;
    }

    .food-art {
        opacity: .55;
    }

    .tomato,
    .burger {
        display: none;
    }

    .ramen {
        width: 250px;
        left: -80px;
        bottom: -30px;
    }
}

@media (max-width: 640px) {
    .arc-bg {
        opacity: .45;
    }

    .arc-label {
        display: none;
    }
}

@media (prefers-reduced-motion: reduce) {

    .food-art,
    .arc-halo {
        animation: none;
    }
}
</style>
