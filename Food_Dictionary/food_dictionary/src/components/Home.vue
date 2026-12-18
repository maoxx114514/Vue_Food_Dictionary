<script setup>
/* ===================================================================
   Home.vue —— 登录之后的「公共布局」
   顶栏和底部文案写在这里，三个子页面（首页 / 智能推荐 / 全部餐食）
   通过 <RouterView> 显示在中间，切换页面时顶栏不会重绘。
   =================================================================== */
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user.js'
import { useSettingsStore } from '../stores/settings.js'
import { isImageAvatar } from '../utils/avatar.js'
import EmojiIcon from './EmojiIcon.vue'

const router = useRouter()
const user = useUserStore()
const settings = useSettingsStore()

/* 退出登录：清掉登录状态，守卫会自动把用户挡回登录页 */
function logout() {
    user.logout()
    router.push('/login')
}
</script>

<template>
    <!-- 这一层 div 是必需的：<Transition> 只能动画「单个根元素」的组件 -->
    <div class="home-page">
        <!-- ================= 顶部导航 ================= -->
        <header class="topbar">
            <div class="topbar-inner">
                <RouterLink class="logo" to="/home/index">
                    <span class="logo-mark"></span>
                    {{ settings.siteName || '一日食光' }}
                </RouterLink>

                <nav class="nav">
                    <!-- active-class：当前路由匹配上时自动加 is-active，样式在 style.css 里 -->
                    <RouterLink to="/home/index" active-class="is-active">首页</RouterLink>
                    <RouterLink to="/home/recommend" active-class="is-active">智能推荐</RouterLink>
                    <RouterLink to="/home/all" active-class="is-active">全部餐食</RouterLink>
                    <RouterLink to="/home/upload" active-class="is-active">上传食谱</RouterLink>
                </nav>

                <div class="auth">
                    <!-- 头像 + 昵称：点击进入个人中心 -->
                    <RouterLink class="auth-user" to="/home/profile" title="个人中心">
                        <el-avatar v-if="isImageAvatar(user.profile.avatar)" :size="28" class="auth-avatar"
                            :src="user.profile.avatar" />
                        <el-avatar v-else :size="28" class="auth-avatar">
                            <EmojiIcon :name="user.profile.avatar" :size="18" />
                        </el-avatar>
                        <span class="auth-name">{{ user.profile.nickname || user.profile.username || '' }}</span>
                    </RouterLink>
                    <el-button round @click="logout">退出登录</el-button>
                </div>
            </div>
        </header>

        <!-- ================= 子页面出口 ================= -->
        <RouterView v-slot="{ Component }">
            <Transition name="fade" mode="out-in">
                <component :is="Component" />
            </Transition>
        </RouterView>

        <!-- ================= 底部文案 ================= -->
        <footer class="tip">每日推荐 · 健康搭配 · 简单上手</footer>
    </div>
</template>
