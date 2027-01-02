<!-- [文件说明] 后台顶部栏：显示当前页面标题、管理员名称和退出登录按钮。 -->

<template>
    <header class="header">
        <div class="header-title-wrap">
            <span class="header-kicker">FOOD ARCHIVE / CONTROL ROOM</span>
            <h1 class="header-title">{{ pageTitle }}</h1>
        </div>

        <div class="header-right">
            <span class="user-name">
                <el-icon><UserFilled /></el-icon>
                {{ adminName }}
            </span>
            <el-button @click="onLogout">退出登录</el-button>
        </div>
    </header>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { me, logout } from '../../api/index.js'
import { clearLogin, getCurrentAdmin, setCurrentAdmin } from '../../utils/index.js'

const route = useRoute()
const router = useRouter()

// 当前页面标题来自 router.js 里每一项的 meta.title
const pageTitle = computed(() => route.meta.title || '')

// 先显示本地保存的管理员信息，进入页面后再向后端确认一次
const admin = ref(getCurrentAdmin())
const adminName = computed(() => {
    // 优先显示昵称，没有昵称时显示账号
    if (!admin.value) return '管理员'
    return admin.value.displayName || admin.value.username || '管理员'
})

onMounted(async () => {
    try {
        const data = await me()
        if (data && data.admin) {
            admin.value = data.admin
            // 后端返回了更新的信息，就同步保存到本地
            setCurrentAdmin(data.admin)
        }
    } catch {
        // 获取管理员信息失败时，顶部栏继续显示本地已有的名称
    }
})

// 退出后清理本地登录信息，并回到登录页
async function onLogout() {
    try {
        // 通知后端退出；即使网络失败，也要清掉本地登录信息
        await logout()
    } catch {
        // 这里不提示错误，避免用户已经退出却被报错打断
    }
    clearLogin()
    ElMessage.success('已退出登录')
    router.push('/login')
}
</script>

<style scoped>
.header {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex: none;
    height: 72px;
    padding: 0 26px;
    border-bottom: 1px solid rgba(20, 54, 95, .12);
    background: rgba(247, 253, 255, .90);
    box-shadow: 0 8px 24px rgba(30, 98, 164, .08);
    backdrop-filter: blur(12px);
}

.header::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    height: 3px;
    background: linear-gradient(90deg, var(--arc-blue), var(--arc-sky) 55%, var(--arc-yellow));
    opacity: .9;
}

.header-title-wrap {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}

.header-kicker {
    color: var(--arc-blue);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.55px;
    line-height: 1.3;
}

.header-title {
    margin: 0;
    color: var(--arc-ink);
    font-size: 19px;
    font-weight: 800;
    letter-spacing: .8px;
    line-height: 1.25;
    text-shadow: 2px 2px 0 rgba(82, 202, 255, .28);
}

.header-right {
    display: flex;
    align-items: center;
    gap: 16px;
}

.user-name {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border: 1px solid var(--arc-line);
    border-radius: 8px;
    background: rgba(255, 253, 247, .78);
    color: #2D5D90;
    font-weight: 600;
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .08);
}

.user-name .el-icon {
    color: var(--arc-blue);
}

@media (max-width: 600px) {
    .header {
        height: 64px;
        padding: 0 12px;
    }

    .user-name {
        display: none;
    }

    .header-kicker {
        display: none;
    }
}
</style>
