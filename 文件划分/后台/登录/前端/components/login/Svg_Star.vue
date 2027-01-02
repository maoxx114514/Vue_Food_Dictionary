<!-- [文件说明] 后台登录页背景里的星星装饰；颜色由父组件通过 color 传入。 -->

<template>
    <svg class="bg-star" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 6 L61 35 L92 38 L68 58 L76 90 L50 72 L24 90 L32 58 L8 38 L39 35 Z"
            :fill="color" stroke="#173d6b" stroke-width="5" stroke-linejoin="round" />
    </svg>
</template>

<script setup>
defineProps({
    color: { type: String, default: '#ffe066' }
})
</script>
