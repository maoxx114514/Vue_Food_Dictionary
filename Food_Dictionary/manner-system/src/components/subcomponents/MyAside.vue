<script setup>
/* 左侧导航：el-menu 开启 router 模式，index 就是路由路径 */
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
    <aside class="layout-aside">
        <div class="aside-label mono">// NAVIGATION</div>

        <el-menu :default-active="route.path" router class="aside-menu">
            <el-menu-item index="/home/dashboard">
                <el-icon><Odometer /></el-icon>
                <span>数据概览</span>
            </el-menu-item>
            <el-menu-item index="/home/dishes">
                <el-icon><Dish /></el-icon>
                <span>菜品管理</span>
            </el-menu-item>
            <el-menu-item index="/home/recipe-audit">
                <el-icon><DocumentChecked /></el-icon>
                <span>食谱审核</span>
            </el-menu-item>
            <el-menu-item index="/home/dictionary">
                <el-icon><CollectionTag /></el-icon>
                <span>字典管理</span>
            </el-menu-item>
            <el-menu-item index="/home/users">
                <el-icon><UserFilled /></el-icon>
                <span>管理员管理</span>
            </el-menu-item>
            <el-menu-item index="/home/app-users">
                <el-icon><User /></el-icon>
                <span>前台用户</span>
            </el-menu-item>
            <el-menu-item index="/home/settings">
                <el-icon><Setting /></el-icon>
                <span>系统设置</span>
            </el-menu-item>
        </el-menu>

        <div class="aside-foot">
            <div class="aside-foot-tag mono">MYSQL CONNECTED</div>
            <div class="aside-foot-text">数据来自本地数据库 food_dictionary（端口 3308）</div>
        </div>
    </aside>
</template>

<style scoped>
.layout-aside {
    display: flex;
    flex-direction: column;
    width: 224px;
    flex: none;
    background: #0D1215;
    border-right: 1px solid #1F272D;
}

.aside-label {
    padding: 18px 18px 10px;
    font-size: 12.5px;
    letter-spacing: .1em;
    color: #6B7A84;
}

.aside-menu {
    --el-menu-bg-color: transparent;
    --el-menu-text-color: #A9B9C2;
    --el-menu-hover-bg-color: rgba(255, 255, 255, .05);
    --el-menu-active-color: var(--el-color-primary);
    --el-menu-border-color: transparent;
    --el-menu-item-height: 46px;
    border-right: 0;
    padding: 0 8px;
}

.aside-menu :deep(.el-menu-item) {
    height: 46px;
    margin-bottom: 4px;
    padding-left: 14px !important;
    border-radius: 4px;
    font-size: 16px;
    letter-spacing: .03em;
}

/* 当前选中：半透明琥珀底 + 左侧亮条 */
.aside-menu :deep(.el-menu-item.is-active) {
    background: rgba(245, 165, 36, .10);
    box-shadow: inset 2px 0 0 var(--el-color-primary);
    font-weight: 600;
}

.aside-menu :deep(.el-menu-item .el-icon) {
    margin-right: 10px;
    font-size: 19px;
}

.aside-foot {
    margin-top: auto;
    padding: 16px 18px;
    border-top: 1px solid #1F272D;
}

.aside-foot-tag {
    display: inline-block;
    padding: 2px 7px;
    border: 1px solid #3A4750;
    border-radius: 2px;
    font-size: 11.5px;
    letter-spacing: .08em;
    color: var(--el-color-primary);
}

.aside-foot-text {
    margin-top: 8px;
    font-size: 12.5px;
    line-height: 1.6;
    color: #7A8992;
}

@media (max-width: 900px) {
    .layout-aside {
        width: 64px;
    }

    .aside-label,
    .aside-foot,
    .aside-menu :deep(.el-menu-item span) {
        display: none;
    }

    .aside-menu :deep(.el-menu-item) {
        justify-content: center;
        padding-left: 0 !important;
    }

    .aside-menu :deep(.el-menu-item .el-icon) {
        margin-right: 0;
    }
}
</style>
