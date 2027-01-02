<!-- [文件说明] 后台左侧菜单：显示五个管理入口，并高亮当前页面。 -->

<template>
    <aside class="menu">
        <div class="brand-wrap">
            <div class="brand">
                <span class="logo-mark"></span>
                <span class="brand-text">
                    <b>一日食光</b>
                    <small>FOOD ARCHIVE</small>
                </span>
            </div>
            <span class="brand-tag">ADMIN / MENU</span>
        </div>

        <!-- router 表示点击菜单项后直接跳转到 index 对应的地址 -->
        <el-menu :default-active="route.path" router class="menu-list">
            <el-menu-item index="/home/dashboard">
                <el-icon><Odometer /></el-icon>
                <span>数据概览</span>
            </el-menu-item>

            <el-menu-item index="/home/dishes">
                <el-icon><Dish /></el-icon>
                <span>菜品管理</span>
            </el-menu-item>

            <el-menu-item index="/home/recipes">
                <el-icon><DocumentChecked /></el-icon>
                <span>食谱审核</span>
            </el-menu-item>

            <el-menu-item index="/home/tags">
                <el-icon><CollectionTag /></el-icon>
                <span>标签管理</span>
            </el-menu-item>

            <el-menu-item index="/home/users">
                <el-icon><User /></el-icon>
                <span>用户管理</span>
            </el-menu-item>
        </el-menu>
    </aside>
</template>

<script setup>
import { useRoute } from 'vue-router'

// 当前地址，用来决定菜单里哪一项高亮
const route = useRoute()
</script>

<style scoped>
.menu {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: none;
    width: 220px;
    border-right: 1px solid rgba(20, 54, 95, .13);
    background-color: #F2FBFF;
    background-image:
        radial-gradient(rgba(47, 127, 255, .10) 1px, transparent 1.5px),
        linear-gradient(180deg, #F8FDFF 0%, #E3F6FF 100%);
    background-size: 24px 24px, 100% 100%;
    box-shadow: 4px 0 18px rgba(30, 98, 164, .08);
}

.menu::after {
    content: '';
    position: absolute;
    top: 0;
    right: -1px;
    width: 3px;
    height: 100%;
    background: linear-gradient(180deg, var(--arc-sky), var(--arc-blue) 45%, var(--arc-yellow));
    opacity: .8;
    pointer-events: none;
}

.menu::before {
    content: 'FOOD ARCHIVE';
    position: absolute;
    right: 0;
    bottom: 17px;
    left: 0;
    color: rgba(47, 127, 255, .55);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 2.2px;
    text-align: center;
    pointer-events: none;
}

.brand-wrap {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 11px;
    padding: 20px 16px 16px;
    border-bottom: 1px dashed var(--arc-line-strong);
}

.brand {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    color: var(--arc-ink);
}

.brand-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    line-height: 1.08;
}

.brand-text b {
    font-size: 18px;
    font-weight: 800;
    letter-spacing: .8px;
}

.brand-text small {
    color: var(--arc-blue);
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 1.45px;
}

.brand-tag {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 4px;
    background: var(--arc-ink);
    color: #fff;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.4px;
    line-height: 1.4;
    transform: skewX(-7deg);
    box-shadow: 3px 3px 0 var(--arc-yellow);
}

.menu-list {
    --el-menu-bg-color: transparent;
    --el-menu-text-color: #2D5D90;
    --el-menu-hover-bg-color: #E3F6FF;
    --el-menu-active-color: #FFFFFF;
    padding: 12px 10px;
    border-right: 0;
    background: transparent;
}

.menu-list :deep(.el-menu-item) {
    height: 46px;
    margin-bottom: 6px;
    border: 1px solid transparent;
    border-radius: 10px;
    color: #2D5D90;
    font-weight: 600;
    transition: background .18s ease, color .18s ease, box-shadow .18s ease, border-color .18s ease;
}

.menu-list :deep(.el-menu-item .el-icon) {
    color: var(--arc-blue);
}

.menu-list :deep(.el-menu-item:hover) {
    border-color: var(--arc-line);
    background: #E3F6FF;
    color: var(--arc-ink);
}

.menu-list :deep(.el-menu-item.is-active) {
    border-color: transparent;
    background: linear-gradient(135deg, var(--arc-sky), var(--arc-blue));
    color: #fff;
    font-weight: 700;
    box-shadow: 3px 3px 0 rgba(17, 59, 112, .20);
}

.menu-list :deep(.el-menu-item.is-active .el-icon) {
    color: #fff;
}

@media (max-width: 800px) {
    .menu {
        width: 64px;
    }

    .brand-wrap {
        align-items: center;
        padding: 14px 0 12px;
    }

    .brand {
        justify-content: center;
    }

    .brand-text,
    .brand-tag,
    .menu::before,
    .menu-list :deep(.el-menu-item span) {
        display: none;
    }

    .menu-list {
        padding: 10px 7px;
    }

    .menu-list :deep(.el-menu-item) {
        justify-content: center;
        padding: 0 !important;
    }
}
</style>
