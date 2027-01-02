// [文件说明] 后台路由表和登录守卫
import { createRouter, createWebHashHistory } from 'vue-router'

// 路由实例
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
                    path: 'recipe-audit',
                    component: () => import('./components/subcomponents/MyRecipeAudit.vue'),
                    meta: { title: '食谱审核' }
                },
                {
                    path: 'dictionary',
                    component: () => import('./components/subcomponents/MyDictionary.vue'),
                    meta: { title: '字典管理' }
                },
                {
                    path: 'categories',
                    redirect: '/home/dictionary',
                    meta: { title: '字典管理' }
                },
                {
                    path: 'users',
                    component: () => import('./components/subcomponents/MyUsers.vue'),
                    meta: { title: '管理员管理' }
                },
                {
                    path: 'app-users',
                    component: () => import('./components/subcomponents/MyAppUsers.vue'),
                    meta: { title: '前台用户' }
                }
            ]
        },
        { path: '/:pathMatch(.*)*', redirect: '/home/dashboard' }
    ]
})

router.beforeEach((to) => {
    if (to.path === '/login') return true
    const token = localStorage.getItem('token')
    if (!token) return '/login'
    return true
})

export default router
