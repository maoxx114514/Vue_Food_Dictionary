import { createApp } from 'vue'
import App from './App.vue'
import router from './router.js'

// 样式顺序：Element Plus 亮色 → 暗色主题变量 → 项目自定义（最后加载，优先级最高）
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import './style.css'

import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

const app = createApp(App)

// 全局注册 Element Plus 的所有图标，模板里直接写 <Dish />、<Plus /> 就能用
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(key, component)
}

app.use(router)
app.use(ElementPlus, { locale: zhCn })
app.mount('#app')
