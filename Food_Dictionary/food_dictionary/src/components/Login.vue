<script setup>
// [文件说明] 前台登录页


import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../stores/user.js'

// 路由实例
const router = useRouter()
// 路由相关实例
const route = useRoute()
// 用户状态实例
const user = useUserStore()

// 账号输入
const username = ref(String(route.query.username || ''))
// 密码输入
const password = ref('')
// 错误提示信息
const errorMsg = ref('')
// 加载状态
const loading = ref(false)

// 注册成功提示
const registeredNotice = route.query.registered === '1' && route.query.username
    ? `注册成功！请使用账号「${route.query.username}」登录`
    : ''

// 监听状态变化并刷新数据
watch([username, password], () => {
    errorMsg.value = ''
})

// 校验并提交登录
async function onLogin() {
    if (loading.value) return
    errorMsg.value = ''
    loading.value = true
    const ok = await user.login(username.value, password.value)
    loading.value = false
    if (!ok) {
        errorMsg.value = user.lastError || '账号或密码不正确，请再试一次'
        return
    }
    router.push('/home/index')
}
</script>

<template>
    <div class="login-page">
        <el-card class="login-card" shadow="always">
            <div class="login-brand">
                <span class="logo-mark"></span>
                <span>一日食光</span>
            </div>

            <h1 class="login-title">欢迎回来</h1>
            <p class="login-sub">登录后，继续寻找适合你的那一餐</p>

            <el-form class="login-form" label-position="top">
                <el-alert v-if="registeredNotice" class="form-success" :title="registeredNotice" type="success"
                    :closable="false" show-icon />

                <el-form-item label="账号">
                    <el-input id="username" v-model.trim="username" size="large"
                        placeholder="请输入账号"
                        autocomplete="username" @keyup.enter="onLogin" />
                </el-form-item>

                <el-form-item label="密码">
                    <el-input id="password" v-model.trim="password" size="large" type="password" show-password
                        placeholder="请输入密码" autocomplete="current-password" @keyup.enter="onLogin" />
                </el-form-item>

                <el-alert v-if="errorMsg" class="form-error" :title="errorMsg" type="error" :closable="false" show-icon />

                <el-button class="login-submit" type="primary" size="large" round color="#1E1B18"
                    :loading="loading" @click="onLogin">
                    登 录
                </el-button>

                <div class="login-links">
                    <RouterLink class="login-link" to="/register">还没有账号？点这里注册</RouterLink>
                    <span class="login-link-dot">·</span>
                    <RouterLink class="login-link" to="/forgot">忘记密码</RouterLink>
                </div>
            </el-form>
        </el-card>
    </div>
</template>

<style scoped>

.login-page {
    display: grid;
    place-items: center;
    min-height: 100vh;
    padding: 24px;
    background:
        radial-gradient(900px 420px at 12% 0%, #FCEBD8 0%, rgba(252, 235, 216, 0) 60%),
        radial-gradient(760px 380px at 92% 100%, #E9F1DE 0%, rgba(233, 241, 222, 0) 60%),
        #F4EEE6;
}

.login-card {
    width: 100%;
    max-width: 430px;
    --el-card-padding: 38px 40px 30px;
    --el-card-border-radius: 26px;
    --el-card-border-color: transparent;
    --el-card-bg-color: #FBF7F1;
    box-shadow: 0 24px 60px rgba(120, 95, 70, .12);
}

.login-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: .5px;
    color: #231F1B;
}

.login-title {
    margin: 22px 0 0;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.5px;
    color: #241F1A;
}

.login-sub {
    margin: 10px 0 26px;
    font-size: 14.5px;
    color: #7B6C5C;
}

.login-form :deep(.el-form-item) {
    margin-bottom: 16px;
}

.login-form :deep(.el-form-item__label) {
    height: auto;
    line-height: 1.4;
    padding-bottom: 7px;
    font-size: 13.5px;
    color: #6B5F52;
}

.login-form :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px #D9B98C inset, 0 0 0 4px rgba(243, 228, 203, .8);
}

.form-error,
.form-success {
    margin-bottom: 14px;
}

.login-submit {
    width: 100%;
    margin-top: 6px;
    font-size: 15.5px;
    letter-spacing: 2px;
}

.login-links {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin: 16px 0 0;
    font-size: 12.5px;
    color: #A99C8C;
}

.login-link {
    color: #2F5D3A;
    cursor: pointer;
    text-decoration: none;
}

.login-link:hover {
    text-decoration: underline;
}

.login-link-dot {
    color: #CFC4B6;
}
</style>
