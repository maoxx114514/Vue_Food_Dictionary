<!-- [文件说明] 后台登录页的背景装饰：天空渐变、点阵、斜纹、圆环、星星和食物插画。 -->

<template>
    <!-- aria-hidden 表示这些内容只是装饰，读屏软件可以忽略 -->
    <div class="login-bg" aria-hidden="true">
        <!-- 点阵、斜纹和圆环 -->
        <div class="bg-grid"></div>
        <div class="bg-band band-one"></div>
        <div class="bg-band band-two"></div>
        <div class="bg-halo halo-one"></div>
        <div class="bg-halo halo-two"></div>

        <!-- 左上角的小标签 -->
        <div class="bg-label">
            <b>FOOD ARCHIVE</b>
            <span>ADMIN / CONTROL ROOM</span>
        </div>

        <!-- 两颗漂浮的星星 -->
        <LoginStar class="star-one" />
        <LoginStar class="star-two" color="#7ee8ff" />

        <!-- 漂浮的食物插画，图片来自 public/icons -->
        <img class="food food-ramen" :src="'/icons/1f35c.svg'" alt="" />
        <img class="food food-bento" :src="'/icons/1f371.svg'" alt="" />
        <img class="food food-broccoli" :src="'/icons/1f966.svg'" alt="" />
        <img class="food food-tomato" :src="'/icons/1f345.svg'" alt="" />
    </div>
</template>

<script setup>
import LoginStar from './Svg_Star.vue'
</script>

<style scoped>
.login-bg {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
}

.bg-grid {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(255, 255, 255, .85) 0 2px, transparent 2px);
    background-size: 88px 88px;
    opacity: .6;
}

.bg-band {
    position: absolute;
    left: -15%;
    width: 130%;
    height: 170px;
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

.bg-halo {
    position: absolute;
    border-radius: 50%;
    animation: haloDrift 12s ease-in-out infinite alternate;
}

.halo-one {
    top: -250px;
    left: -200px;
    width: 620px;
    height: 620px;
    border: 20px dashed rgba(47, 157, 255, .20);
}

.halo-two {
    right: -170px;
    bottom: -190px;
    width: 480px;
    height: 480px;
    border: 18px solid rgba(255, 216, 78, .28);
    box-shadow: inset 0 0 0 22px rgba(255, 255, 255, .18);
}

.bg-label {
    position: absolute;
    top: 28px;
    left: 32px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 18px 10px 16px;
    border-left: 6px solid #2f8fff;
    border-radius: 4px 14px 14px 4px;
    background: rgba(255, 255, 255, .86);
    box-shadow: 5px 5px 0 rgba(20, 67, 122, .12);
    transform: skewX(-7deg);
}

.bg-label b {
    color: #14365f;
    font-size: 15px;
    letter-spacing: 1px;
}

.bg-label span {
    color: #4f7ea8;
    font-size: 11px;
    letter-spacing: 1px;
}

.bg-star {
    position: absolute;
    filter: drop-shadow(0 12px 16px rgba(24, 92, 160, .14));
}

.star-one {
    right: 20%;
    bottom: 12%;
    width: clamp(42px, 5vw, 70px);
    animation: float 4.8s ease-in-out infinite;
}

.star-two {
    top: 19%;
    left: 19%;
    width: clamp(30px, 3.5vw, 48px);
    opacity: .9;
    animation: float 5.8s ease-in-out infinite reverse;
}

.food {
    position: absolute;
    filter: drop-shadow(0 18px 22px rgba(24, 92, 160, .16));
    animation: float 7s ease-in-out infinite;
}

.food-ramen {
    bottom: -30px;
    left: clamp(-70px, 2vw, 34px);
    width: clamp(220px, 25vw, 360px);
}

.food-bento {
    top: 10%;
    right: clamp(-40px, 4vw, 54px);
    width: clamp(150px, 15vw, 220px);
    animation-duration: 8s;
    animation-direction: reverse;
}

.food-broccoli {
    top: 17%;
    left: 15%;
    width: clamp(54px, 6vw, 86px);
    animation-duration: 5s;
}

.food-tomato {
    right: 15%;
    bottom: 17%;
    width: clamp(50px, 5.5vw, 78px);
    animation-duration: 4.4s;
    animation-direction: reverse;
}

@keyframes float {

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

@media (max-width: 900px) {
    .bg-label {
        top: 16px;
        left: 16px;
        transform: scale(.9) skewX(-7deg);
        transform-origin: top left;
    }

    .food-bento,
    .food-broccoli,
    .food-tomato,
    .star-two {
        display: none;
    }

    .food-ramen {
        left: -80px;
        opacity: .62;
        width: 280px;
    }
}

@media (max-width: 560px) {
    .bg-label,
    .food {
        display: none;
    }

    .halo-one {
        top: -340px;
        left: -280px;
    }
}

@media (prefers-reduced-motion: reduce) {

    .food,
    .bg-star,
    .bg-halo {
        animation: none;
    }
}
</style>
