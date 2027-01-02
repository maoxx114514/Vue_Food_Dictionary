<!-- [组件说明] 登录页背景里的拉面矢量插画；内部包含蒸汽和筷子两组动画。 -->

<template>
    <svg class="food-art ramen" viewBox="0 0 440 440" aria-hidden="true">
        <!-- 蒸汽：三根向上飘的曲线，上升动画写在下方样式里 -->
        <g class="steam">
            <path class="steam-one" d="M150 108 C126 78 174 62 150 30" />
            <path class="steam-two" d="M220 96 C198 66 244 52 220 20" />
            <path class="steam-three" d="M288 108 C266 80 310 64 288 34" />
        </g>
        <g class="ramen-body">
            <path d="M58 205 C66 312 128 368 220 368 C312 368 374 312 382 205 Z"
                fill="#55c9ff" stroke="#173d6b" stroke-width="7" stroke-linejoin="round" />
            <path d="M90 254 C120 296 170 322 220 322 C270 322 320 296 350 254"
                fill="none" stroke="#c0f3ff" stroke-width="8" stroke-linecap="round" opacity=".9" />
            <path d="M118 292 C150 322 182 336 220 336 C258 336 290 322 322 292"
                fill="none" stroke="#2e9be8" stroke-width="6" stroke-linecap="round" opacity=".65" />
            <ellipse cx="220" cy="205" rx="162" ry="42" fill="#fffdf7" stroke="#173d6b" stroke-width="7" />
            <ellipse cx="220" cy="205" rx="132" ry="28" fill="#ffd466" stroke="#173d6b" stroke-width="5" />
            <path d="M120 206 C150 172 190 238 220 206 C250 174 300 236 326 204"
                fill="none" stroke="#fff5c7" stroke-width="9" stroke-linecap="round" />
            <path d="M142 190 C170 224 200 180 228 212 C254 240 292 192 314 216"
                fill="none" stroke="#fff8dd" stroke-width="6" stroke-linecap="round" opacity=".85" />
            <g class="egg">
                <ellipse cx="300" cy="190" rx="46" ry="30" transform="rotate(-15 300 190)"
                    fill="#fffdf7" stroke="#173d6b" stroke-width="5" />
                <circle cx="302" cy="188" r="16" fill="#ffc83d" stroke="#173d6b" stroke-width="4" />
            </g>
            <g class="naruto">
                <circle cx="132" cy="190" r="22" fill="#fffdf7" stroke="#173d6b" stroke-width="4" />
                <path d="M122 182 C132 174 142 182 136 192 C130 200 120 194 124 186 C128 180 138 186 134 192"
                    fill="none" stroke="#ff8f8f" stroke-width="4" stroke-linecap="round" />
            </g>
            <g class="green-onion" fill="#7bdc8f" stroke="#173d6b" stroke-width="3">
                <circle cx="180" cy="190" r="6" />
                <circle cx="200" cy="182" r="5" />
                <circle cx="250" cy="204" r="6" />
                <circle cx="164" cy="204" r="5" />
                <circle cx="226" cy="192" r="5" />
            </g>
        </g>
        <!-- 筷子：成对画两遍，深色描边叠浅色内芯 -->
        <g class="chopsticks">
            <line x1="306" y1="42" x2="208" y2="188" stroke="#173d6b" stroke-width="10" stroke-linecap="round" />
            <line x1="306" y1="42" x2="208" y2="188" stroke="#ffb65c" stroke-width="4" stroke-linecap="round" />
            <line x1="342" y1="54" x2="242" y2="196" stroke="#173d6b" stroke-width="10" stroke-linecap="round" />
            <line x1="342" y1="54" x2="242" y2="196" stroke="#ffb65c" stroke-width="4" stroke-linecap="round" />
        </g>
    </svg>
</template>

<style scoped>
/* 三根蒸汽共用一套上升动画，后两根用延迟错开时间 */
.steam path {
    fill: none;
    stroke: #ffffff;
    stroke-width: 9;
    stroke-linecap: round;
    opacity: .9;
    animation: steamRise 3.8s ease-in-out infinite;
}

.steam .steam-two {
    animation-delay: .6s;
}

.steam .steam-three {
    animation-delay: 1.2s;
}

/* 筷子围绕画布右上方的固定点轻微摆动 */
.chopsticks {
    animation: chopstickTilt 6s ease-in-out infinite;
    transform-origin: 310px 50px;
}

@keyframes steamRise {
    0% {
        opacity: .15;
        transform: translateY(8px);
    }

    45% {
        opacity: .95;
    }

    100% {
        opacity: 0;
        transform: translateY(-18px);
    }
}

@keyframes chopstickTilt {

    0%,
    100% {
        transform: rotate(0deg);
    }

    50% {
        transform: rotate(-5deg);
    }
}

@media (prefers-reduced-motion: reduce) {

    .steam path,
    .chopsticks {
        animation: none;
    }
}
</style>
