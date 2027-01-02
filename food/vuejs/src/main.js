// 应用入口：创建 Vue 应用，接入 Pinia、路由和 Element Plus
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
import './style.css'
import App from './App.vue'
import router from './router/index.js'
import { useUserStore } from './store/user.js'
import { useDictStore } from './store/dict.js'

// 创建应用和状态管理实例
const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.use(router)
app.use(ElementPlus, { locale: zhCn })

const user = useUserStore()
const dict = useDictStore()

// 先恢复登录状态和字典，再挂载页面，避免页面刚打开时数据还没回来
async function start() {
    await user.restore()
    await dict.load(true)
    app.mount('#app')
}

// 每次切换页面时刷新字典（load 内部有缓存，不会重复请求）
router.afterEach(() => dict.load(true))
start()
