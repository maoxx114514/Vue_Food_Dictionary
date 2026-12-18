import { createRouter, createWebHashHistory } from 'vue-router'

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
        }
      ]
    },

    // 地址写错时，兜底回首页
    { path: '/:pathMatch(.*)*', redirect: '/home/index' }
  ]
})

/* ===================================================================
   全局前置守卫：没登录就别想进 /home
   这里用 localStorage 里的 token 判断，和参考项目一致。
   以后接数据库，只要登录成功后照样存 token，这里不用改。
   =================================================================== */
router.beforeEach((to) => {
  const token = localStorage.getItem('token')

  // 去登录页：已登录的话没必要再看登录页，直接送回首页
  if (to.path === '/login') {
    if (token) return '/home/index'
    return true
  }

  // 其它页面：没有 token 就去登录
  if (!token) return '/login'
  return true
})

export default router
