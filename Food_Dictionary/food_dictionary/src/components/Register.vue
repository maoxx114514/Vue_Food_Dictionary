<script setup>
/* ===================================================================
   Register.vue —— 注册页
   1) 账号（username，用于登录）、昵称（nickname，显示在页面上）、密码、确认密码、密保问题、密保答案（都必填）
   2) 校验交给 Pinia 的 user store（register），成功后账号写入后端 app_user 表（接口 POST /api/auth/register）
   3) 注册成功跳回登录页，并把账号带过去方便直接登录
   =================================================================== */
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../stores/user.js'
import { useSettingsStore } from '../stores/settings.js'
import { SECURITY_QUESTIONS } from '../data/securityQuestions.js'

const router = useRouter()
const user = useUserStore()
const settings = useSettingsStore()
const submitting = ref(false)

// 账号用于登录（username），昵称用于页面显示（nickname）
const username = ref('')
const nickname = ref('')
const password = ref('')
const confirmPassword = ref('')
const question = ref('')
const answer = ref('')
const errorMsg = ref('')

// 用户一改任何一项，就把上一次的错误提示清掉
watch([username, nickname, password, confirmPassword, question, answer], () => {
    errorMsg.value = ''
})

async function onRegister() {
    if (submitting.value) return
    errorMsg.value = ''
    // 账号：2~16 位中文/字母/数字/下划线
    if (!username.value) {
        errorMsg.value = '请输入账号'
        return
    }
    const usernameLen = Array.from(username.value).length
    if (usernameLen < 2 || usernameLen > 16) {
        errorMsg.value = '账号长度需为 2~16 位'
        return
    }
    if (!/^[A-Za-z0-9_\u4e00-\u9fa5]+$/.test(username.value)) {
        errorMsg.value = '账号只能包含中文、字母、数字和下划线'
        return
    }
    // 昵称：1~12 个字
    if (!nickname.value) {
        errorMsg.value = '请输入昵称'
        return
    }
    if (Array.from(nickname.value).length > 12) {
        errorMsg.value = '昵称最多 12 个字'
        return
    }
    // 密码只限制最小长度 6 位（不限制最大长度）
    if (password.value.length < 6) {
        errorMsg.value = '密码太短了，至少需要 6 位'
        return
    }
    if (password.value !== confirmPassword.value) {
        errorMsg.value = '两次输入的密码不一致'
        return
    }
    submitting.value = true
    try {
        const result = await user.register({
            username: username.value,
            nickname: nickname.value,
            password: password.value,
            confirmPassword: confirmPassword.value,
            question: question.value,
            answer: answer.value
        })
        if (!result.ok) {
            errorMsg.value = result.message
            return
        }
        ElMessage.success('注册成功，请使用账号登录')
        router.push({ path: '/login', query: { username: result.username, registered: '1' } })
    } finally {
        submitting.value = false
    }
}

function goLogin() {
    router.push('/login')
}
</script>

<template>
    <div class="auth-page">
        <el-card class="auth-card" shadow="always">
            <div class="auth-brand">
                <span class="logo-mark"></span>
                <span>{{ settings.siteName || '一日食光' }}</span>
            </div>

            <h1 class="auth-title">创建账号</h1>
            <p class="auth-sub">注册并设置密保问题，忘记密码时可以通过它找回</p>

            <el-form class="auth-form register-form" label-position="top">
                <el-form-item label="账号">
                    <el-input id="reg-username" v-model.trim="username" size="large" maxlength="16"
                        placeholder="2~16 位，中文/字母/数字/下划线，用于登录" autocomplete="username" />
                </el-form-item>

                <el-form-item label="昵称">
                    <el-input id="reg-nickname" v-model.trim="nickname" size="large" maxlength="12"
                        placeholder="1~12 个字，显示在顶栏和个人中心" autocomplete="nickname" />
                </el-form-item>

                <el-form-item label="密码">
                    <el-input id="reg-password" v-model.trim="password" size="large" type="password"
                        show-password placeholder="至少 6 位" autocomplete="new-password" />
                </el-form-item>

                <el-form-item label="确认密码">
                    <el-input id="reg-confirm" v-model.trim="confirmPassword" size="large"
                        type="password" show-password placeholder="请再次输入密码" autocomplete="new-password"
                        @keyup.enter="onRegister" />
                </el-form-item>

                <el-form-item label="密保问题">
                    <el-select id="reg-question" v-model="question" class="question-select" size="large" filterable
                        allow-create default-first-option clearable placeholder="选择一个问题，或直接输入自定义问题">
                        <el-option v-for="q in SECURITY_QUESTIONS" :key="q" :label="q" :value="q" />
                    </el-select>
                </el-form-item>

                <el-form-item label="密保答案">
                    <el-input id="reg-answer" v-model.trim="answer" size="large" maxlength="30"
                        placeholder="填写答案（忘记密码时要回答）" autocomplete="off" @keyup.enter="onRegister" />
                    <p class="question-tip">答案请自己牢记，以后忘记密码时会用到。</p>
                </el-form-item>

                <el-alert v-if="errorMsg" class="form-error" :title="errorMsg" type="error" :closable="false" show-icon />

                <el-button class="auth-submit" type="primary" size="large" round color="#1E1B18" :loading="submitting" @click="onRegister">
                    注 册
                </el-button>

                <div class="auth-links">
                    <a class="link-item" @click="goLogin">已有账号？去登录</a>
                    <span class="link-dot">·</span>
                    <RouterLink class="link-item" to="/forgot">忘记密码</RouterLink>
                </div>
            </el-form>
        </el-card>
    </div>
</template>

<style scoped>
.auth-page {
    display: grid;
    place-items: center;
    min-height: 100vh;
    padding: 24px;
    background:
        radial-gradient(900px 420px at 12% 0%, #FCEBD8 0%, rgba(252, 235, 216, 0) 60%),
        radial-gradient(760px 380px at 92% 100%, #E9F1DE 0%, rgba(233, 241, 222, 0) 60%),
        #F4EEE6;
}

.auth-card {
    width: 100%;
    max-width: 440px;
    --el-card-padding: 26px 40px 22px;
    --el-card-border-radius: 26px;
    --el-card-border-color: transparent;
    --el-card-bg-color: #FBF7F1;
    box-shadow: 0 24px 60px rgba(120, 95, 70, .12);
}

.auth-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: .5px;
    color: #231F1B;
}

.auth-title {
    margin: 14px 0 0;
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -0.5px;
    color: #241F1A;
}

.auth-sub {
    margin: 8px 0 16px;
    font-size: 13.5px;
    line-height: 1.6;
    color: #7B6C5C;
}

.auth-form :deep(.el-form-item) {
    margin-bottom: 11px;
}

.auth-form :deep(.el-form-item__label) {
    height: auto;
    line-height: 1.4;
    padding-bottom: 6px;
    font-size: 13.5px;
    color: #6B5F52;
}

.auth-form :deep(.el-input__wrapper.is-focus),
.auth-form :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1px #D9B98C inset, 0 0 0 4px rgba(243, 228, 203, .8);
}

.question-select {
    width: 100%;
}

.question-tip {
    margin: 6px 0 0;
    font-size: 12px;
    line-height: 1.5;
    color: #A99C8C;
}

.form-error {
    margin-bottom: 14px;
}

.auth-submit {
    width: 100%;
    margin-top: 6px;
    font-size: 15.5px;
    letter-spacing: 2px;
}

.auth-links {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin: 12px 0 0;
    font-size: 12.5px;
    color: #A99C8C;
}

.link-item {
    color: #2F5D3A;
    cursor: pointer;
    text-decoration: none;
}

.link-item:hover {
    text-decoration: underline;
}

.link-dot {
    color: #CFC4B6;
}
</style>
