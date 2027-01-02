// 后台路由表：登录页、主布局和各管理页面
import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/', redirect: '/login' },
        { path: '/login', component: () => import('./components/login/Login.vue') },
        {
            path: '/home',
            component: () => import('./components/layout/Admin_Layout.vue'),
            redirect: '/home/dashboard',
            children: [
                {
                    path: 'dashboard',
                    component: () => import('./components/dashboard/Dashboard.vue'),
                    meta: { title: '数据概览' }
                },
                {
                    path: 'dishes',
                    component: () => import('./components/dishes/Dishes.vue'),
                    meta: { title: '菜品管理' }
                },
                {
                    path: 'recipes',
                    component: () => import('./components/recipes/Recipes.vue'),
                    meta: { title: '食谱审核' }
                },
                {
                    // 兼容以前的地址
                    path: 'recipe-audit',
                    redirect: '/home/recipes'
                },
                {
                    path: 'tags',
                    component: () => import('./components/tags/Tags.vue'),
                    meta: { title: '标签管理' }
                },
                {
                    path: 'users',
                    component: () => import('./components/users/Users.vue'),
                    meta: { title: '用户管理' }
                }
            ]
        },
        // 地址写错时回到后台首页
        { path: '/:pathMatch(.*)*', redirect: '/home/dashboard' }
    ]
})

// 没有登录时只能访问登录页
router.beforeEach((to) => {
    if (to.path === '/login') return true
    return localStorage.getItem('token') ? true : '/login'
})

export default router
