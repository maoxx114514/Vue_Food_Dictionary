// [文件说明] 前台路由表和登录访问守卫
import { createRouter, createWebHashHistory } from 'vue-router'
import { useUserStore } from './stores/user.js'

// 路由实例
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/home/index' },

    { path: '/login', component: () => import('./components/Login.vue') },
    { path: '/register', component: () => import('./components/Register.vue') },
    { path: '/forgot', component: () => import('./components/ForgotPassword.vue') },

    {
      path: '/home',
      component: () => import('./components/Home.vue'),
      redirect: '/home/index',
      children: [
        {
          path: 'index',
          component: () => import('./components/index.vue')
        },
        {
          path: 'recommend',
          component: () => import('./components/Recommend.vue')
        },
        {
          path: 'all',
          component: () => import('./components/AllDishes.vue')
        },
        {
          path: 'upload',
          component: () => import('./components/UploadRecipe.vue')
        },
        {
          path: 'profile',
          component: () => import('./components/Profile.vue')
        }
      ]
    },

    { path: '/:pathMatch(.*)*', redirect: '/home/index' }
  ]
})

// 需要保持显示顶部导航的页面
const AUTH_PAGES = ['/login', '/register', '/forgot']

router.beforeEach((to) => {
  // 用户状态实例
  const user = useUserStore()

  if (AUTH_PAGES.includes(to.path)) {
    if (user.token) return '/home/index'
    return true
  }

  if (!user.token) return '/login'
  return true
})

export default router
