<script setup>
/* 顶部栏：品牌 + 当前页面名 + 系统状态 + 当前账号 / 退出登录 */
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { adminLogout, adminMe } from '../../api/index.js'
import { clearLogin, getCurrentAdmin, setCurrentAdmin } from '../../utils/adminAuth.js'

const route = useRoute()
const router = useRouter()

// 路由表里每个子页面都配了 meta.title，这里显示当前页面的名字
const pageTitle = computed(() => route.meta.title || '')

const admin = ref(getCurrentAdmin())
const adminName = computed(() => admin.value?.displayName || admin.value?.username || 'admin')

onMounted(async () => {
    try {
        const data = await adminMe()
        admin.value = data.admin
        setCurrentAdmin(data.admin)
    } catch {
        // 401 时 request 拦截器会清理登录态并跳回登录页
    }
})

async function onLogout() {
    try {
        await adminLogout()
    } catch {
        // 即使后端调用失败也清理本地登录态
    }
    clearLogin()
    ElMessage.success('已退出登录')
    router.push('/login')
}
</script>

<template>
    <header class="layout-header">
        <div class="layout-header-left">
            <span class="brand-mark mono">FD</span>
            <div class="brand-text">
                <div class="brand-name">
                    一日食光
                    <span class="brand-tag mono">ADMIN</span>
                </div>
                <div class="brand-sub mono">FOOD DICTIONARY · CONSOLE</div>
            </div>
        </div>

        <div class="layout-header-center mono">
            <span class="slash">//</span> {{ pageTitle }}
        </div>

        <div class="layout-header-right">
            <span class="sys-state">
                <span class="sys-dot"></span>
                <span class="mono sys-text">SYSTEM ONLINE</span>
            </span>

            <el-divider direction="vertical" />

            <span class="user-chip">
                <el-icon><UserFilled /></el-icon>
                <span class="user-name">{{ adminName }}</span>
            </span>

            <el-button @click="onLogout">退出登录</el-button>
        </div>
    </header>
</template>

<style scoped>
.layout-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: 62px;
    flex: none;
    padding: 0 18px;
    background: #0E1316;
    border-bottom: 1px solid #232B31;
}

.layout-header-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
}

.brand-mark {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    flex: none;
    border: 1px solid var(--el-color-primary);
    border-radius: 4px;
    background: rgba(245, 165, 36, .08);
    color: var(--el-color-primary);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 1px;
}

.brand-name {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: .5px;
    color: var(--el-text-color-primary);
    white-space: nowrap;
}

.brand-tag {
    padding: 2px 7px;
    border: 1px solid #3A4750;
    border-radius: 2px;
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: .06em;
    color: var(--el-color-primary);
}

.brand-sub {
    margin-top: 2px;
    font-size: 11.5px;
    letter-spacing: .1em;
    color: var(--el-text-color-secondary);
    white-space: nowrap;
}

.layout-header-center {
    flex: 1;
    min-width: 0;
    text-align: center;
    font-size: 14px;
    letter-spacing: .08em;
    color: var(--el-text-color-regular);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.layout-header-center .slash {
    color: var(--el-color-primary);
}

.layout-header-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: none;
}

.sys-state {
    display: flex;
    align-items: center;
    gap: 7px;
}

.sys-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--el-color-primary);
    box-shadow: 0 0 8px rgba(245, 165, 36, .8);
    animation: blink 1.6s ease-in-out infinite;
}

@keyframes blink {

    0%,
    100% {
        opacity: 1;
    }

    50% {
        opacity: .25;
    }
}

.sys-text {
    font-size: 12px;
    letter-spacing: .06em;
    color: var(--el-text-color-secondary);
}

.user-chip {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 14.5px;
    color: var(--el-text-color-regular);
}

@media (max-width: 900px) {
    .layout-header-center {
        display: none;
    }

    .sys-state {
        display: none;
    }
}
</style>
