<script setup>
/* ===================================================================
   Home.vue —— 后台公共布局（完全照参考项目的结构）
   顶部栏 + 左侧菜单 + 右侧内容区（router-view 渲染各管理页）
   =================================================================== */
import MyHeader from './subcomponents/MyHeader.vue'
import MyAside from './subcomponents/MyAside.vue'
</script>

<template>
    <div class="home-container">
        <!-- 顶部栏 -->
        <MyHeader />

        <!-- 主体：左侧菜单 + 内容区 -->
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

/* 内容区：淡淡的方格背景，加强“终端 / 控制台”的感觉 */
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
