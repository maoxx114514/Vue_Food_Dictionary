<script setup>
// [文件说明] 前台根组件，只显示路由页面


import { RouterView } from 'vue-router'
</script>

<template>
    <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
            <component :is="Component" />
        </Transition>
    </RouterView>
</template>
