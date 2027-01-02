// 路由守卫：未登录只能访问登录相关页面，已登录不能再去登录页
import { useUserStore } from '../store/user.js'

// 登录、注册、忘记密码页不需要登录
const AUTH_PAGES = ['/login', '/register', '/forgot']

// 在 router/index.js 创建路由后调用
export default function setupGuard(router) {
    router.beforeEach((to) => {
        const user = useUserStore()
        // 登录、注册、忘记密码页：已登录就直接回首页
        if (AUTH_PAGES.includes(to.path)) return user.token ? '/home/index' : true
        // 其他页面：没有 token 就跳到登录页
        return user.token ? true : '/login'
    })
}
