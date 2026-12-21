<script setup>
/* ===================================================================
   Login.vue —— 后台登录页
   账号密码暂时写死 admin / 123456（和前台、参考项目一致），
   以后接数据库时把校验换成 axios 请求即可。
   =================================================================== */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { adminLogin } from '../api/index.js'
import { setLogin } from '../utils/adminAuth.js'

const router = useRouter()

const username = ref('')
const password = ref('')
const errorMsg = ref('')
const loading = ref(false)

async function onLogin() {
    if (loading.value) return
    errorMsg.value = ''
    if (!username.value) {
        errorMsg.value = '请输入管理员账号'
        return
    }
    if (!password.value) {
        errorMsg.value = '请输入密码'
        return
    }

    loading.value = true
    try {
        const data = await adminLogin({ username: username.value, password: password.value })
        setLogin(data.token, data.admin)
        router.push('/home')
    } catch (err) {
        errorMsg.value = err?.message || '账号或密码不正确，请重试'
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <div class="login-page">
        <div class="login-card">
            <div class="login-top mono">
                <span class="dot"></span>
                RESTRICTED ACCESS // ADMIN CONSOLE
            </div>

            <div class="login-brand">
                <span class="brand-mark mono">FD</span>
                <div>
                    <div class="brand-name">一日食光 · 管理后台</div>
                    <div class="brand-sub mono">FOOD DICTIONARY CONSOLE</div>
                </div>
            </div>

            <h1 class="login-title">身份验证</h1>
            <p class="login-sub">请输入管理员账号，登录后可管理菜品、字典、审核与系统设置</p>

            <el-form class="login-form" label-position="top">
                <el-form-item label="账号">
                    <el-input id="username" v-model.trim="username" size="large" placeholder="请输入账号"
                        autocomplete="username" @keyup.enter="onLogin">
                        <template #prefix>
                            <el-icon><User /></el-icon>
                        </template>
                    </el-input>
                </el-form-item>

                <el-form-item label="密码">
                    <el-input id="password" v-model.trim="password" size="large" type="password" show-password
                        placeholder="请输入密码" autocomplete="current-password" @keyup.enter="onLogin">
                        <template #prefix>
                            <el-icon><Lock /></el-icon>
                        </template>
                    </el-input>
                </el-form-item>

                <el-alert v-if="errorMsg" class="login-error" :title="errorMsg" type="error" :closable="false"
                    show-icon />

                <el-button class="login-btn" type="primary" size="large" :loading="loading"
                    @click="onLogin">登 录</el-button>

                <!-- <p class="login-hint mono">DEFAULT ACCOUNT: admin / 123456</p> -->
            </el-form>
        </div>

        <div class="login-foot mono">FOOD DICTIONARY CONSOLE · v1.0 · MYSQL CONNECTED</div>
    </div>
</template>

<style scoped>
.login-page {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 100vh;
    padding: 24px;
    background:
        radial-gradient(720px 420px at 50% 0%, rgba(245, 165, 36, .09), transparent 62%),
        linear-gradient(rgba(255, 255, 255, .028) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, .028) 1px, transparent 1px),
        #0B0E10;
    background-size: auto, 32px 32px, 32px 32px, auto;
}

/* 卡片 + 左上/右下两个琥珀色直角，做出“控制面板”的感觉 */
.login-card {
    position: relative;
    width: 100%;
    max-width: 470px;
    padding: 36px 40px 28px;
    background: #11161A;
    border: 1px solid #27313A;
    border-radius: 6px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, .55);
}

.login-card::before,
.login-card::after {
    content: '';
    position: absolute;
    width: 16px;
    height: 16px;
}

.login-card::before {
    top: -1px;
    left: -1px;
    border-top: 2px solid var(--el-color-primary);
    border-left: 2px solid var(--el-color-primary);
}

.login-card::after {
    right: -1px;
    bottom: -1px;
    border-right: 2px solid var(--el-color-primary);
    border-bottom: 2px solid var(--el-color-primary);
}

.login-top {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 24px;
    font-size: 12.5px;
    letter-spacing: .08em;
    color: #93A4AE;
}

.login-top .dot,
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

.login-brand {
    display: flex;
    align-items: center;
    gap: 12px;
}

.brand-mark {
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    flex: none;
    border: 1px solid var(--el-color-primary);
    border-radius: 4px;
    background: rgba(245, 165, 36, .08);
    color: var(--el-color-primary);
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 1px;
}

.brand-name {
    font-size: 18px;
    font-weight: 700;
    letter-spacing: .5px;
    color: var(--el-text-color-primary);
}

.brand-sub {
    margin-top: 3px;
    font-size: 12px;
    letter-spacing: .1em;
    color: var(--el-text-color-secondary);
}

.login-title {
    margin: 26px 0 0;
    font-size: 28px;
    font-weight: 800;
    letter-spacing: 1px;
    color: var(--el-text-color-primary);
}

.login-sub {
    margin: 10px 0 26px;
    font-size: 15px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
}

.login-form :deep(.el-form-item) {
    margin-bottom: 16px;
}

.login-form :deep(.el-form-item__label) {
    height: auto;
    padding-bottom: 6px;
    font-family: Consolas, "Cascadia Code", monospace;
    font-size: 13.5px;
    letter-spacing: .08em;
    color: var(--el-text-color-secondary);
}

.login-error {
    margin-bottom: 14px;
}

.login-btn {
    width: 100%;
    margin-top: 4px;
    font-size: 16px;
    letter-spacing: 4px;
    font-weight: 700;
}

.login-hint {
    margin: 16px 0 0;
    text-align: center;
    font-size: 13px;
    letter-spacing: .05em;
    color: var(--el-text-color-secondary);
}

.login-foot {
    position: absolute;
    bottom: 18px;
    left: 0;
    right: 0;
    text-align: center;
    font-size: 12px;
    letter-spacing: .1em;
    color: #5B6871;
}
</style>
