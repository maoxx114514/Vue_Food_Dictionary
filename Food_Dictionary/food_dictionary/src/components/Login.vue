<script setup>
/* ===================================================================
   Login.vue —— 登录页
   1) 账号密码交给 Pinia 的 user store，通过后端 POST /api/auth/login 校验（默认账号 admin / 123456；也可在注册页分别填写账号和昵称创建新账号）
   2) 校验通过后存 token，再播放一段「进度条加载」动画
   3) 动画播完淡出遮罩，跳转到主站首页
   表单、输入框、按钮、提示条、进度条都换成了 Element Plus 组件
   =================================================================== */
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../stores/user.js'
import { useSettingsStore } from '../stores/settings.js'

const router = useRouter()
const route = useRoute()
const user = useUserStore()
const settings = useSettingsStore()

// 从注册 / 忘记密码页跳回来时，把账号预先填上，省得再输一遍
const username = ref(String(route.query.username || ''))
const password = ref('')
const errorMsg = ref('')

// 刚注册完跳回来：提示刚才填写的登录账号
const registeredNotice = route.query.registered === '1' && route.query.username
    ? `注册成功！请使用账号「${route.query.username}」登录`
    : ''

watch([username, password], () => {
    errorMsg.value = ''
})

/* 加载动画用到的状态 */
const loading = ref(false)
const fading = ref(false)
const progress = ref(0)
const loadingText = ref('正在验证账号…')

/* el-progress 的 color 传一段包含 gradient 的字符串，就会直接当成背景渐变用 */
const progressGradient = 'linear-gradient(90deg, #F3D3AE 0%, #E8B98A 60%, #2F5D3A 100%)'

/* 把 setTimeout 包成 Promise，这样就能用 await 一行行写，读起来是同步的顺序 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function onLogin() {
    if (loading.value) return // 防止连点
    errorMsg.value = ''

    // ---- 1. 校验账号：user store 调用后端 POST /api/auth/login ----
    const ok = await user.login(username.value, password.value)
    if (!ok) {
        errorMsg.value = user.lastError || '账号或密码不正确，请再试一次'
        return
    }

    // ---- 2. 登录成功：token / 用户名已经由 store 写入并同步到 localStorage ----

    // ---- 3. 假装在加载数据：进度条走走停停 ----
    loading.value = true
    progress.value = 12
    loadingText.value = '正在验证账号…'
    await sleep(260)

    progress.value = 38
    loadingText.value = '正在同步菜品数据…'
    await sleep(620)

    progress.value = 64
    await sleep(420)

    progress.value = 82
    loadingText.value = '正在生成今日推荐…'
    await sleep(680)

    progress.value = 100
    loadingText.value = '马上就好…'
    await sleep(420)

    // ---- 4. 遮罩淡出，进入首页 ----
    fading.value = true
    await sleep(400)
    router.push('/home/index')
}
</script>

<template>
    <div class="login-page">
        <el-card class="login-card" shadow="always">
            <div class="login-brand">
                <span class="logo-mark"></span>
                <span>{{ settings.siteName || '一日食光' }}</span>
            </div>

            <h1 class="login-title">欢迎回来</h1>
            <p class="login-sub">登录后，继续寻找适合你的那一餐</p>

            <!-- label-position="top"：标签放在输入框上面，和原来的排版一致 -->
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

                <!-- 错误提示：Element Plus 的 el-alert -->
                <el-alert v-if="errorMsg" class="form-error" :title="errorMsg" type="error" :closable="false" show-icon />

                <el-button class="login-submit" type="primary" size="large" round color="#1E1B18" @click="onLogin">
                    登 录
                </el-button>

                <div class="login-links">
                    <RouterLink class="login-link" to="/register">还没有账号？点这里注册</RouterLink>
                    <span class="login-link-dot">·</span>
                    <RouterLink class="login-link" to="/forgot">忘记密码</RouterLink>
                </div>
            </el-form>
        </el-card>

        <!-- ============ 加载遮罩：登录成功后播放，播完淡出 ============ -->
        <Transition name="fade">
            <div v-if="loading" class="loading-mask" :class="{ 'is-fading': fading }">
                <div class="loading-box">
                    <span class="logo-mark loading-logo"></span>
                    <p class="loading-brand">{{ settings.siteName || '一日食光' }}</p>
                    <p class="loading-text">{{ loadingText }}</p>

                    <el-progress class="loading-progress" :percentage="progress" :stroke-width="8" :show-text="false"
                        :color="progressGradient" />

                    <p class="progress-num">{{ progress }}%</p>
                </div>
            </div>
        </Transition>
    </div>
</template>

<style scoped>
/* ---------- 整页背景：和首页同一套奶油色（遮罩、布局是手写的） ---------- */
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

/* ---------- 登录卡片：el-card + 覆盖它的 CSS 变量 ---------- */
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

/* ---------- 表单微调：让 Element Plus 控件贴合原来的尺寸/配色 ---------- */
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

/* 输入框聚焦：保留原来「蜜桃色描边 + 一圈柔和光晕」的效果 */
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

/* ---------- 加载遮罩 ---------- */
.loading-mask {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: grid;
    place-items: center;
    background: #F4EEE6;
    transition: opacity .4s ease;
}

/* 加了这个类就整体淡出，随后路由跳转 */
.loading-mask.is-fading {
    opacity: 0;
}

.loading-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 320px;
}

.loading-logo {
    width: 34px;
    height: 34px;
    border-width: 3px;
}

.loading-brand {
    margin: 16px 0 4px;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 1px;
    color: #241F1A;
}

.loading-text {
    margin: 0 0 22px;
    font-size: 13.5px;
    color: #8C847A;
}

/* el-progress 轨道颜色：用它的 CSS 变量换成奶油色 */
.loading-progress {
    width: 100%;
    --el-border-color-lighter: #EFE5D8;
}

.progress-num {
    margin: 12px 0 0;
    font-size: 12.5px;
    color: #A99C8C;
}
</style>
