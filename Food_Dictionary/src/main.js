import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './style.css'
import App from './App.vue'
import router from './router.js'

const app = createApp(App)

// 注册路由：之后模板里就能直接用 <RouterView> 和 <RouterLink> 了
app.use(router)

// 注册 Element Plus：全局组件（el-button / el-input ...）和样式
app.use(ElementPlus)

app.mount('#app')
