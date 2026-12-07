<script setup>
/* ===================================================================
   Login.vue —— 登录页
   1) 账号密码先写死成 admin / 123456（以后接数据库时换成 axios 请求）
   2) 校验通过后存 token，再播放一段「进度条加载」动画
   3) 动画播完淡出遮罩，跳转到主站首页
   =================================================================== */
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const username = ref('')
const password = ref('')
const errorMsg = ref('')

/* 加载动画用到的状态 */
const loading = ref(false)
const fading = ref(false)
const progress = ref(0)
const loadingText = ref('正在验证账号…')

/* 把 setTimeout 包成 Promise，这样就能用 await 一行行写，读起来是同步的顺序 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function onLogin() {
    if (loading.value) return // 防止连点
    errorMsg.value = ''

    // ---- 1. 校验账号 ----
    if (username.value !== 'admin' || password.value !== '123456') {
        errorMsg.value = '账号或密码不正确，请再试一次'
        return
    }

    // ---- 2. 登录成功：存 token（以后换成后端返回的 token）----
    localStorage.setItem('token', 'Bearer admin-token')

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
        <div class="login-card">
            <div class="login-brand">
                <span class="logo-mark"></span>
                <span>一日食光</span>
            </div>

            <h1 class="login-title">欢迎回来</h1>
            <p class="login-sub">登录后，继续寻找适合你的那一餐</p>

            <form class="login-form" @submit.prevent="onLogin">
                <label class="form-label" for="username">账号</label>
                <input id="username" v-model.trim="username" class="form-control" type="text"
                    placeholder="请输入账号" autocomplete="username" />

                <label class="form-label" for="password">密码</label>
                <input id="password" v-model.trim="password" class="form-control" type="password"
                    placeholder="请输入密码" autocomplete="current-password" />

                <p v-if="errorMsg" class="form-error">{{ errorMsg }}</p>

                <button class="btn btn-dark login-submit" type="submit">登 录</button>

                <p class="form-hint">还未有账号？ 点这里注册</p>
            </form>
        </div>

        <!-- ============ 加载遮罩：登录成功后播放，播完淡出 ============ -->
        <Transition name="fade">
            <div v-if="loading" class="loading-mask" :class="{ 'is-fading': fading }">
                <div class="loading-box">
                    <span class="logo-mark loading-logo"></span>
                    <p class="loading-brand">一日食光</p>
                    <p class="loading-text">{{ loadingText }}</p>

                    <div class="progress-track">
                        <div class="progress-bar" :style="{ width: progress + '%' }"></div>
                    </div>

                    <p class="progress-num">{{ progress }}%</p>
                </div>
            </div>
        </Transition>
    </div>
</template>

<style scoped>
/* ---------- 整页背景：和首页同一套奶油色 ---------- */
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

/* ---------- 登录卡片 ---------- */
.login-card {
    width: 100%;
    max-width: 430px;
    padding: 38px 40px 30px;
    background: #FBF7F1;
    border-radius: 26px;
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

/* ---------- 表单 ---------- */
.form-label {
    display: block;
    margin-bottom: 7px;
    font-size: 13.5px;
    color: #6B5F52;
}

.form-control {
    width: 100%;
    height: 46px;
    margin-bottom: 16px;
    padding: 0 14px;
    border: 1.5px solid #EADFD0;
    border-radius: 12px;
    background: #FFFDF9;
    font-family: inherit;
    font-size: 15px;
    color: #241F1A;
    outline: none;
    transition: border-color .2s ease, box-shadow .2s ease;
}

.form-control::placeholder {
    color: #B7AB9C;
}

.form-control:focus {
    border-color: #D9B98C;
    box-shadow: 0 0 0 4px rgba(243, 228, 203, .8);
}

.form-error {
    margin: -4px 0 14px;
    padding: 9px 12px;
    border-radius: 10px;
    background: #FBE2DC;
    font-size: 13.5px;
    color: #A8452F;
}

.login-submit {
    width: 100%;
    height: 46px;
    margin-top: 6px;
    font-size: 15.5px;
    letter-spacing: 2px;
}

.form-hint {
    margin: 16px 0 0;
    text-align: center;
    font-size: 12.5px;
    color: #A99C8C;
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

.progress-track {
    width: 100%;
    height: 8px;
    overflow: hidden;
    border-radius: 999px;
    background: #EFE5D8;
}

.progress-bar {
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #F3D3AE 0%, #E8B98A 60%, #2F5D3A 100%);
    /* 宽度变化时自动补间，看起来是平滑增长的 */
    transition: width .5s ease;
}

.progress-num {
    margin: 12px 0 0;
    font-size: 12.5px;
    color: #A99C8C;
}
</style>
