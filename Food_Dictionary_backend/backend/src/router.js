import { createRouter, createWebHashHistory } from 'vue-router'

/* ===================================================================
   一日食光 · 管理后台路由
   写法参考 manager-system/src/router.js：
   - hash 路由：地址是 /#/home/dishes 这种，刷新不会 404
   - 懒加载：component: () => import(...)
   - /home 是后台布局（头部 + 左侧菜单 + 内容区），子页面渲染在它里面
   - meta.title 给顶部栏显示当前页面名称用
   =================================================================== */
const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/', redirect: '/login' },
        { path: '/login', component: () => import('./components/Login.vue') },
        {
            path: '/home',
            component: () => import('./components/Home.vue'),
            redirect: '/home/dashboard',
            children: [
                {
                    path: 'dashboard',
                    component: () => import('./components/subcomponents/MyDashboard.vue'),
                    meta: { title: '数据概览' }
                },
                {
                    path: 'dishes',
                    component: () => import('./components/subcomponents/MyDishes.vue'),
                    meta: { title: '菜品管理' }
                },
                {
                    path: 'categories',
                    component: () => import('./components/subcomponents/MyCategories.vue'),
                    meta: { title: '分类管理' }
                },
                {
                    path: 'users',
                    component: () => import('./components/subcomponents/MyUsers.vue'),
                    meta: { title: '用户管理' }
                },
                {
                    path: 'settings',
                    component: () => import('./components/subcomponents/MySettings.vue'),
                    meta: { title: '系统设置' }
                }
            ]
        },
        // 地址写错时兜底回首页
        { path: '/:pathMatch(.*)*', redirect: '/home/dashboard' }
    ]
})

/* 全局前置守卫：没登录就一律回登录页（和参考项目一致，用 localStorage 里的 token 判断） */
router.beforeEach((to) => {
    if (to.path === '/login') return true
    const token = localStorage.getItem('token')
    if (!token) return '/login'
    return true
})

export default router
