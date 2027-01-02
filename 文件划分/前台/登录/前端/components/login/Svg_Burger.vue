<!-- [组件说明] 登录页背景里的汉堡矢量插画；右上角四颗小点负责闪动。 -->

<template>
    <svg class="food-art burger" viewBox="0 0 420 420" aria-hidden="true">
        <ellipse cx="210" cy="350" rx="164" ry="34" fill="#dff7ff" stroke="#173d6b" stroke-width="6" />
        <g class="burger-body">
            <path d="M96 290 Q96 338 210 338 Q324 338 324 290 L324 276 Q210 296 96 276 Z"
                fill="#f2bb6d" stroke="#173d6b" stroke-width="7" stroke-linejoin="round" />
            <rect x="100" y="246" width="220" height="44" rx="22" fill="#754737" stroke="#173d6b" stroke-width="7" />
            <path d="M98 230 Q120 210 146 226 Q170 204 196 224 Q222 202 248 224 Q274 204 300 226 Q318 212 326 230
                L326 250 Q290 264 250 250 Q210 264 170 250 Q130 264 98 250 Z"
                fill="#84dc8d" stroke="#173d6b" stroke-width="6" stroke-linejoin="round" />
            <path d="M102 222 L200 208 L320 222 L300 250 L252 234 L206 256 L160 234 L122 252 Z"
                fill="#ffd35c" stroke="#173d6b" stroke-width="6" stroke-linejoin="round" />
            <circle cx="150" cy="214" r="24" fill="#ff8f7a" stroke="#173d6b" stroke-width="5" />
            <circle cx="272" cy="214" r="24" fill="#ff8f7a" stroke="#173d6b" stroke-width="5" />
            <path d="M100 200 C110 98 310 98 320 200 Q210 224 100 200 Z"
                fill="#f5c77a" stroke="#173d6b" stroke-width="7" stroke-linejoin="round" />
            <g fill="#fffdf7" stroke="#173d6b" stroke-width="3">
                <ellipse cx="166" cy="144" rx="9" ry="4" transform="rotate(-24 166 144)" />
                <ellipse cx="222" cy="130" rx="9" ry="4" transform="rotate(-8 222 130)" />
                <ellipse cx="270" cy="150" rx="9" ry="4" transform="rotate(16 270 150)" />
                <ellipse cx="196" cy="170" rx="8" ry="4" transform="rotate(-14 196 170)" />
            </g>
        </g>
        <g class="sparkle" fill="#fffdf7">
            <circle cx="72" cy="112" r="7" />
            <circle cx="354" cy="100" r="5" />
            <circle cx="362" cy="270" r="6" />
            <circle cx="58" cy="236" r="4" />
        </g>
    </svg>
</template>

<style scoped>
/* 汉堡周围的小白点用透明度变化做出闪烁效果 */
.sparkle {
    animation: twinkle 2.8s ease-in-out infinite;
}

@keyframes twinkle {

    0%,
    100% {
        opacity: .25;
    }

    50% {
        opacity: 1;
    }
}

@media (prefers-reduced-motion: reduce) {
    .sparkle {
        animation: none;
    }
}
</style>
