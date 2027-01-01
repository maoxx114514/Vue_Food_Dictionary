<script setup>
// [文件说明] 后台主布局：侧栏、顶栏和内容区


import MyHeader from './subcomponents/MyHeader.vue'
import MyAside from './subcomponents/MyAside.vue'
</script>

<template>
    <div class="home-container">

        <MyHeader />

        <div class="home-main-box">
            <MyAside />

            <div class="home-main-body">
                <RouterView v-slot="{ Component }">
                    <Transition name="fade" mode="out-in">
                        <component :is="Component" />
                    </Transition>
                </RouterView>
            </div>
        </div>
    </div>
</template>

<style scoped>
.home-container {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: #0B0E10;
}

.home-main-box {
    display: flex;
    flex: 1;
    min-height: 0;
}

.home-main-body {
    flex: 1;
    min-width: 0;
    overflow: auto;
    padding: 20px 24px 30px;
    background-image:
        linear-gradient(rgba(255, 255, 255, .022) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, .022) 1px, transparent 1px);
    background-size: 30px 30px;
}
</style>
