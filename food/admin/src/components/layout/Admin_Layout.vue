<!-- [文件说明] 后台主布局：左边显示侧边菜单，右边显示顶部栏和当前管理页面。 -->

<template>
    <div class="layout">
        <!-- 左侧导航菜单 -->
        <SideMenu />

        <div class="layout-main">
            <!-- 右侧顶部栏 -->
            <TopHeader />

            <!-- 右侧内容区：根据地址显示对应的管理页面 -->
            <main class="layout-content">
                <RouterView v-slot="{ Component }">
                    <Transition name="fade" mode="out-in">
                        <component :is="Component" />
                    </Transition>
                </RouterView>
            </main>
        </div>
    </div>
</template>

<script setup>
import SideMenu from './Side_Menu.vue'
import TopHeader from './Top_Header.vue'
</script>

<style scoped>
.layout {
    position: relative;
    display: flex;
    height: 100%;
    background: transparent;
}

.layout-main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
}

.layout-content {
    flex: 1;
    overflow: auto;
    padding: 24px 26px;
}

@media (max-width: 800px) {
    .layout-content {
        padding: 16px 14px;
    }
}
</style>
