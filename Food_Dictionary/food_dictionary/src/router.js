import { createRouter, createWebHashHistory } from 'vue-router'
import { useUserStore } from './stores/user.js'

/* ===================================================================
   一日食光 · 路由表
   写法参考 manager-system/src/router.js：
   - createWebHashHistory：地址栏是 /#/home 这种，刷新不会 404，部署最简单
   - component: () => import(...)：按需加载，打开哪个页面才下载哪个页面的代码
   - redirect：访问父级路径时自动跳到默认子页面
   =================================================================== */
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    // 访问根路径时，直接去首页
    { path: '/', redirect: '/home/index' },

    // 登录页
    { path: '/login', component: () => import('./components/Login.vue') },
    // 注册页（设置密保问题）
    { path: '/register', component: () => import('./components/Register.vue') },
    // 忘记密码（通过密保问题找回）
    { path: '/forgot', component: () => import('./components/ForgotPassword.vue') },

    // 登录后的主站：Home.vue 是公共布局（顶栏 + 底部文案），子页面渲染在它里面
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

    // 地址写错时，兜底回首页
    { path: '/:pathMatch(.*)*', redirect: '/home/index' }
  ]
})

/* ===================================================================
   全局前置守卫：没有登录状态就只能待在登录页
   登录状态由 Pinia 的 user store 管理（内部仍会同步 localStorage）
   =================================================================== */
const AUTH_PAGES = ['/login', '/register', '/forgot']

router.beforeEach((to) => {
  const user = useUserStore()

  // 登录 / 注册 / 忘记密码页：已登录的话没必要再看，直接送回首页
  if (AUTH_PAGES.includes(to.path)) {
    if (user.token) return '/home/index'
    return true
  }

  // 其它页面：没有 token 就去登录
  if (!user.token) return '/login'
  return true
})

export default router
