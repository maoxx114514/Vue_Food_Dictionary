import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './style.css'
import App from './App.vue'
import router from './router.js'
import { useUserStore } from './stores/user.js'
import { useSettingsStore } from './stores/settings.js'
import { useDictionaryStore } from './stores/dictionary.js'

const app = createApp(App)
const pinia = createPinia()

// Pinia 注册要在 router 之前：路由守卫里会读取 user store
app.use(pinia)

// 注册路由：之后模板里就能直接用 <RouterView> 和 <RouterLink> 了
app.use(router)

// 注册 Element Plus：全局组件（el-button / el-input ...）和样式
app.use(ElementPlus)

/* 启动时先把「登录身份 / 公开设置 / 已审核字典」准备好，再挂载页面
   （后端没启动时各 store 会降级为默认值，不会卡住页面） */
async function bootstrap() {
    const userStore = useUserStore()
    await userStore.restoreSession()
    await Promise.allSettled([
        useSettingsStore().load(),
        useDictionaryStore().load(true)
    ])
    app.mount('#app')
}

bootstrap()
