// [文件说明] 前台应用入口：初始化 Pinia、路由、Element Plus 并挂载页面
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './style.css'
import App from './App.vue'
import router from './router.js'
import { useUserStore } from './stores/user.js'
import { useDictionaryStore } from './stores/dictionary.js'

// Express 实例
const app = createApp(App)
// 创建 Pinia 状态管理实例
const pinia = createPinia()
app.use(pinia)
app.use(router)
app.use(ElementPlus)

// 应用启动初始化
async function bootstrap() {
    const userStore = useUserStore()
    await userStore.restoreSession()
    await Promise.allSettled([useDictionaryStore().load(true)])
    app.mount('#app')
}

router.afterEach(() => { useDictionaryStore(pinia).load(true) })
bootstrap()
