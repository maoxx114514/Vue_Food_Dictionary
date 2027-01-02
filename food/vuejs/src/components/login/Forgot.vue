<script setup>
// [文件说明] 找回密码页：查询密保问题并重置密码


import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../stores/user.js'

// 路由实例
const router = useRouter()
// 用户状态实例
const user = useUserStore()
// 是否正在处理
const processing = ref(false)

// 找回密码当前步骤
const step = ref(1)
// 账号输入
const username = ref('')
// 查询到的账号
const accountName = ref('')
// 密保问题
const question = ref('')
// 密保答案
const answer = ref('')
// 新密码
const newPassword = ref('')
// 确认密码
const confirmPassword = ref('')
// 错误提示信息
const errorMsg = ref('')

// 监听状态变化并刷新数据
watch([username, answer, newPassword, confirmPassword], () => {
    errorMsg.value = ''
})

// 校验账号并进入下一步
async function onNext() {
    if (processing.value) return
    errorMsg.value = ''
    processing.value = true
    try {
        const result = await user.getSecurityQuestion(username.value)
        if (!result.ok) {
            errorMsg.value = result.message
            return
        }
        accountName.value = result.username
        question.value = result.question
        step.value = 2
    } finally {
        processing.value = false
    }
}

// 返回上一步
function onBack() {
    errorMsg.value = ''
    answer.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    step.value = 1
}

// 校验密保答案并重置密码
async function onReset() {
    if (processing.value) return
    errorMsg.value = ''
    if (newPassword.value.length < 6) {
        errorMsg.value = '密码太短了，至少需要 6 位'
        return
    }
    if (newPassword.value !== confirmPassword.value) {
        errorMsg.value = '两次输入的新密码不一致'
        return
    }
    processing.value = true
    try {
        const result = await user.resetPasswordBySecurity({
            username: accountName.value,
            answer: answer.value,
            newPassword: newPassword.value,
            confirmPassword: confirmPassword.value
        })
        if (!result.ok) {
            errorMsg.value = result.message
            return
        }
        ElMessage.success('密码已重置，请用新密码登录')
        router.replace({ path: '/login', query: { username: accountName.value } })
    } finally {
        processing.value = false
    }
}
</script>

<template>
    <div class="auth-page">
        <el-card class="auth-card" shadow="always">
            <div class="auth-brand">
                <span class="logo-mark"></span>
                <span>一日食光</span>
            </div>

            <h1 class="auth-title">找回密码</h1>
            <p class="auth-sub">
                {{ step === 1 ? '输入登录账号（注册时填写的账号），通过密保问题重置密码' : '回答密保问题并设置新密码' }}
            </p>

            <div class="step-indicator">
                <span class="step-item" :class="{ 'is-active': step === 1 }">1. 输入账号</span>
                <span class="step-line"></span>
                <span class="step-item" :class="{ 'is-active': step === 2 }">2. 验证密保并重置</span>
            </div>

            <el-form v-if="step === 1" class="auth-form" label-position="top">
                <el-form-item label="账号">
                    <el-input id="forgot-username" v-model.trim="username" size="large" maxlength="32"
                        placeholder="请输入注册时填写的登录账号" autocomplete="username" @keyup.enter="onNext" />
                </el-form-item>

                <el-alert v-if="errorMsg" class="form-error" :title="errorMsg" type="error" :closable="false" show-icon />

                <el-button class="auth-submit" type="primary" size="large" round color="#1E1B18" @click="onNext">
                    下一步
                </el-button>

                <div class="auth-links">
                    <RouterLink class="link-item" to="/login">想起密码了？去登录</RouterLink>
                    <span class="link-dot">·</span>
                    <RouterLink class="link-item" to="/register">还没有账号？去注册</RouterLink>
                </div>
            </el-form>

            <el-form v-else class="auth-form" label-position="top">
                <div class="question-box">
                    <p class="question-row"><span class="question-label">账号</span>{{ accountName }}</p>
                    <p class="question-row"><span class="question-label">密保问题</span>{{ question }}</p>
                </div>

                <el-form-item label="密保答案">
                    <el-input id="forgot-answer" v-model.trim="answer" size="large" maxlength="30" placeholder="请输入注册时设置的答案"
                        autocomplete="off" />
                </el-form-item>

                <el-form-item label="新密码">
                    <el-input id="forgot-password" v-model.trim="newPassword" size="large" type="password"
                        show-password placeholder="至少 6 位，不能和原密码相同" autocomplete="new-password" />
                </el-form-item>

                <el-form-item label="确认新密码">
                    <el-input id="forgot-confirm" v-model.trim="confirmPassword" size="large" type="password"
                        show-password placeholder="请再次输入新密码" autocomplete="new-password"
                        @keyup.enter="onReset" />
                </el-form-item>

                <el-alert v-if="errorMsg" class="form-error" :title="errorMsg" type="error" :closable="false" show-icon />

                <div class="step-actions">
                    <el-button class="back-btn" size="large" round @click="onBack">上一步</el-button>
                    <el-button class="auth-submit" type="primary" size="large" round color="#1E1B18" @click="onReset">
                        重置密码
                    </el-button>
                </div>

                <div class="auth-links">
                    <RouterLink class="link-item" to="/login">返回登录</RouterLink>
                    <span class="link-dot">·</span>
                    <RouterLink class="link-item" to="/register">还没有账号？去注册</RouterLink>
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
    --el-card-padding: 34px 40px 28px;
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
    margin: 20px 0 0;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.5px;
    color: #241F1A;
}

.auth-sub {
    margin: 10px 0 18px;
    font-size: 14px;
    line-height: 1.6;
    color: #7B6C5C;
}

.step-indicator {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 18px;
    font-size: 12.5px;
    color: #B5A898;
}

.step-item.is-active {
    color: #2F5D3A;
    font-weight: 600;
}

.step-line {
    width: 26px;
    height: 1px;
    background: #E0D5C6;
}

.question-box {
    margin-bottom: 14px;
    padding: 12px 14px;
    border-radius: 12px;
    background: #F5EEE4;
}

.question-row {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.8;
    color: #3A332C;
    word-break: break-word;
}

.question-label {
    display: inline-block;
    width: 68px;
    color: #A99C8C;
    font-size: 12.5px;
}

.auth-form :deep(.el-form-item) {
    margin-bottom: 14px;
}

.auth-form :deep(.el-form-item__label) {
    height: auto;
    line-height: 1.4;
    padding-bottom: 6px;
    font-size: 13.5px;
    color: #6B5F52;
}

.auth-form :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px #D9B98C inset, 0 0 0 4px rgba(243, 228, 203, .8);
}

.form-error {
    margin-bottom: 14px;
}

.auth-submit {
    flex: 1;
    font-size: 15.5px;
    letter-spacing: 2px;
}

.step-actions {
    display: flex;
    gap: 10px;
    margin-top: 6px;
}

.back-btn {
    width: 96px;
    flex: none;
}

.auth-links {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin: 16px 0 0;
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
