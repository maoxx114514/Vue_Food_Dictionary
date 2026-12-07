import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router.js'

const app = createApp(App)

// 注册路由：之后模板里就能直接用 <RouterView> 和 <RouterLink> 了
app.use(router)

app.mount('#app')
