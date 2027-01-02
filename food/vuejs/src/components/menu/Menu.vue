<!-- [文件说明] 前台主布局：顶部导航、路由页面和页脚 -->

<template>

    <div class="home-page">

        <header class="topbar">
            <div class="topbar-inner">
                <RouterLink class="logo" to="/home/index">
                    <span class="logo-mark"></span>
                    <span class="logo-text">
                        <b>一日食光</b>
                        <small>FOOD ARCHIVE</small>
                    </span>
                </RouterLink>

                <nav class="nav">

                    <RouterLink to="/home/index" active-class="is-active">
                        <SvgHome />
                        <span class="nav-copy">
                            <span class="nav-zh">首页</span>
                            <small class="nav-en" aria-hidden="true">HOME</small>
                        </span>
                    </RouterLink>
                    <RouterLink to="/home/recommend" active-class="is-active">
                        <SvgSparkle />
                        <span class="nav-copy">
                            <span class="nav-zh">智能推荐</span>
                            <small class="nav-en" aria-hidden="true">PICK</small>
                        </span>
                    </RouterLink>
                    <RouterLink to="/home/all" active-class="is-active">
                        <SvgMenuGrid />
                        <span class="nav-copy">
                            <span class="nav-zh">全部餐食</span>
                            <small class="nav-en" aria-hidden="true">ARCHIVE</small>
                        </span>
                    </RouterLink>
                    <RouterLink to="/home/upload" active-class="is-active">
                        <SvgUpload />
                        <span class="nav-copy">
                            <span class="nav-zh">上传食谱</span>
                            <small class="nav-en" aria-hidden="true">SHARE</small>
                        </span>
                    </RouterLink>
                </nav>

                <div class="auth">

                    <RouterLink class="auth-user" to="/home/profile" title="个人中心">
                        <el-avatar :size="28" class="auth-avatar" :src="user.profile.avatar || '/icons/1f464.svg'" />
                        <span class="auth-name">{{ user.profile.nickname || user.profile.username || '' }}</span>
                    </RouterLink>
                    <el-button round @click="logout">退出登录</el-button>
                </div>
            </div>
        </header>

        <RouterView v-slot="{ Component }">
            <Transition name="fade" mode="out-in">
                <component :is="Component" />
            </Transition>
        </RouterView>

        <footer class="tip">每日推荐 · 健康搭配 · 简单上手</footer>
    </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useUserStore } from '../../store/user.js'
import SvgHome from './Svg_Home.vue'
import SvgSparkle from './Svg_Sparkle.vue'
import SvgMenuGrid from './Svg_MenuGrid.vue'
import SvgUpload from './Svg_Upload.vue'

// 路由实例
const router = useRouter()
// 用户状态实例
const user = useUserStore()

// 退出登录
function logout() {
    user.logout()
    router.push('/login')
}
</script>
