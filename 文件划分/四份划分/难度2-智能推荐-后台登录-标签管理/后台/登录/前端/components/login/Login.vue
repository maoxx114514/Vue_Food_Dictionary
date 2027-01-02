<!-- [文件说明] 后台登录页：检查账号密码，登录成功后进入数据概览。 -->

<template>
    <div class="login-page">
        <!-- 整个页面的背景装饰放在单独的组件里 -->
        <LoginBackground />

        <el-card class="login-card" shadow="never">
            <div class="card-brand">
                <span class="logo-mark"></span>
                <div class="card-brand-text">
                    <b>一日食光</b>
                    <small>FOOD ARCHIVE</small>
                </div>
            </div>

            <span class="login-kicker">ADMIN / SIGN IN</span>
            <h1 class="login-title">一日食光管理后台</h1>
            <p class="login-tip">请使用管理员账号登录</p>

            <!-- @submit.prevent 只是阻止表单默认刷新页面，真正提交在按钮点击时进行 -->
            <el-form label-position="top" @submit.prevent>
                <el-form-item label="账号">
                    <el-input v-model.trim="username" size="large" placeholder="请输入账号"
                        autocomplete="username" @keyup.enter="onLogin" />
                </el-form-item>

                <el-form-item label="密码">
                    <el-input v-model.trim="password" size="large" type="password" show-password
                        placeholder="请输入密码" autocomplete="current-password" @keyup.enter="onLogin" />
                </el-form-item>

                <el-alert v-if="errorMessage" class="login-error" :title="errorMessage" type="error"
                    :closable="false" show-icon />

                <el-button class="login-button" type="primary" size="large" :loading="loading"
                    @click="onLogin">登录</el-button>
            </el-form>

            <div class="login-foot">FOOD ARCHIVE · ADMIN ONLY</div>
        </el-card>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { login } from '../../api/index.js'
import { setLogin } from '../../utils/index.js'
import LoginBackground from './Login_Background.vue'

const router = useRouter()

// 用户在输入框里填写的账号和密码
const username = ref('')
const password = ref('')

// 登录失败时显示在表单里的提示文字
const errorMessage = ref('')

// true 表示正在等后端返回，登录按钮会显示转圈并暂时禁用
const loading = ref(false)

async function onLogin() {
    // 正在登录时，重复点击按钮不再发第二次请求
    if (loading.value) return
    errorMessage.value = ''

    // 先检查两个必填项，避免发出没有意义的请求
    if (!username.value) {
        errorMessage.value = '请输入管理员账号'
        return
    }
    if (!password.value) {
        errorMessage.value = '请输入密码'
        return
    }

    loading.value = true
    try {
        const data = await login({
            username: username.value,
            password: password.value
        })

        // token 和管理员信息都保存在 localStorage，刷新页面后仍然保持登录
        setLogin(data.token, data.admin)
        router.push('/home')
    } catch (err) {
        errorMessage.value = err?.message || '账号或密码不正确，请重试'
    } finally {
        // 不管成功还是失败，请求结束后都要恢复按钮
        loading.value = false
    }
}
</script>

<style scoped>
.login-page {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 100vh;
    padding: 24px;
    overflow: hidden;
    background:
        radial-gradient(900px 520px at 12% 8%, rgba(255, 255, 255, .95), transparent 68%),
        radial-gradient(700px 500px at 90% 88%, rgba(255, 255, 255, .8), transparent 70%),
        linear-gradient(150deg, #c9f0ff 0%, #effbff 36%, #d9f4ff 64%, #f8fdff 100%);
}

.login-card {
    --el-card-padding: 30px 34px 24px;
    position: relative;
    z-index: 2;
    width: 100%;
    max-width: 430px;
    overflow: visible;
    border-radius: 14px;
}

.login-card::before {
    content: '';
    position: absolute;
    top: -12px;
    left: 50%;
    z-index: 3;
    width: 120px;
    height: 24px;
    border: 1px solid rgba(22, 54, 95, .12);
    background: rgba(116, 218, 255, .78);
    box-shadow: 0 3px 8px rgba(22, 54, 95, .10);
    transform: translateX(-50%) rotate(-2deg);
    pointer-events: none;
}

.card-brand {
    display: flex;
    align-items: center;
    gap: 10px;
}

.card-brand-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    line-height: 1.08;
}

.card-brand-text b {
    color: var(--arc-ink);
    font-size: 18px;
    font-weight: 800;
    letter-spacing: .8px;
}

.card-brand-text small {
    color: var(--arc-blue);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.45px;
}

.login-kicker {
    display: inline-block;
    margin-top: 24px;
    padding: 4px 11px;
    border-radius: 4px;
    background: var(--arc-ink);
    color: #fff;
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 1.5px;
    line-height: 1.4;
    transform: skewX(-7deg);
    box-shadow: 3px 3px 0 var(--arc-yellow);
}

.login-title {
    margin: 14px 0 0;
    color: var(--arc-ink);
    font-size: 27px;
    font-weight: 800;
    letter-spacing: .3px;
    line-height: 1.25;
    text-shadow: 3px 3px 0 rgba(82, 202, 255, .32);
}

.login-tip {
    margin: 8px 0 22px;
    color: var(--arc-muted);
    font-size: 14px;
    line-height: 1.6;
}

.login-card :deep(.el-form-item) {
    margin-bottom: 17px;
}

.login-error {
    margin-bottom: 14px;
}

.login-button {
    width: 100%;
    margin-top: 4px;
    letter-spacing: 3px;
}

.login-foot {
    margin-top: 20px;
    padding-top: 14px;
    border-top: 1px dashed var(--arc-line-strong);
    color: rgba(47, 127, 255, .72);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.7px;
    text-align: center;
}

@media (max-width: 560px) {
    .login-page {
        padding: 16px;
    }

    .login-card {
        --el-card-padding: 24px 22px 20px;
    }

    .login-title {
        font-size: 24px;
    }
}
</style>
