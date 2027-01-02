// 前台路由表：登录注册、主布局和各个功能页面
import { createRouter, createWebHashHistory } from 'vue-router'
import setupGuard from './guard.js'

const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        // 登录相关页面共用 Auth 背景布局
        {
            path: '/',
            component: () => import('../components/login/Auth.vue'),
            children: [
                // 默认进入首页
                { path: '', redirect: '/home/index' },
                { path: 'login', component: () => import('../components/login/Login.vue') },
                { path: 'register', component: () => import('../components/login/Register.vue') },
                { path: 'forgot', component: () => import('../components/login/Forgot.vue') }
            ]
        },
        // 主布局：顶部导航固定，子页面显示在 RouterView 中
        {
            path: '/home',
            component: () => import('../components/menu/Menu.vue'),
            redirect: '/home/index',
            children: [
                { path: 'index', component: () => import('../components/home/Home.vue') },
                { path: 'recommend', component: () => import('../components/recommend/Recommend.vue') },
                { path: 'all', component: () => import('../components/all/All.vue') },
                { path: 'upload', component: () => import('../components/upload/Upload.vue') },
                { path: 'profile', component: () => import('../components/user/User.vue') }
            ]
        },
        // 地址写错时回到首页
        { path: '/:pathMatch(.*)*', redirect: '/home/index' }
    ]
})

// 给路由加上登录检查
setupGuard(router)

export default router
