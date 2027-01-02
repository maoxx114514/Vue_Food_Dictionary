<!-- [文件说明] 前台根组件，只显示路由页面 -->

<template>
    <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
            <component :is="Component" />
        </Transition>
    </RouterView>
</template>

<script setup>
import { RouterView } from 'vue-router'
</script>
