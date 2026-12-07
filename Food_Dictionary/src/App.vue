<script setup>
/* 应用根组件：只负责一件事 —— 把当前路由对应的页面渲染出来。
   登录页和主站之间的切换，用 <Transition> 做了淡入淡出。 */
import { RouterView } from 'vue-router'
</script>

<template>
    <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
            <component :is="Component" />
        </Transition>
    </RouterView>
</template>
