# 一日食光 · 管理后台

> 前台项目在 `../../Food_Dictionary/Food_Dictionary`，这里是配套的**管理后台**（独立项目）。
> 目前全部数据来自 `src/mock/data.js` 的静态数组，尚未接入数据库。

## 运行

```bash
npm install
npm run dev
```

默认地址 `http://localhost:5173/`（端口被占用时以控制台输出为准）。  
登录账号：`admin`　密码：`123456`

## 技术栈

| 技术 | 说明 |
| --- | --- |
| Vue 3 | `<script setup>` 组合式 API |
| Vite | 开发服务器 / 构建 |
| vue-router 4 | hash 路由、嵌套路由（/home 布局 + 子页面）、登录守卫 |
| Element Plus | 表格、表单、弹窗、菜单、开关、消息提示、图标（暗色主题） |
| 纯 CSS | 终端风格布局、配色变量覆盖、登录页装饰 |

## 目录结构（参考 manager-system 的后台架构）

```
backend
├─ index.html                # <html class="dark"> 启用暗色主题
├─ package.json
├─ vite.config.js
└─ src
   ├─ main.js                # 入口：Element Plus / 暗色变量 / 图标 / 路由
   ├─ App.vue                # <RouterView />
   ├─ router.js              # 路由表 + 登录守卫
   ├─ style.css              # 全局样式 + Element Plus 主题变量覆盖
   ├─ mock/data.js           # 模拟数据：分类、菜品、账号、系统设置
   └─ components
      ├─ Login.vue           # 登录页
      ├─ Home.vue            # 后台布局：头部 + 左侧菜单 + router-view
      └─ subcomponents
         ├─ MyHeader.vue     # 顶部栏（当前页面名 / 退出登录）
         ├─ MyAside.vue      # 左侧菜单（el-menu router 模式）
         ├─ MyDashboard.vue  # 数据概览（统计卡片 + 分类分布 + 最新菜品）
         ├─ MyDishes.vue     # 菜品管理（搜索 / 筛选 / 分页 / 增删改 / 上下架）
         ├─ MyCategories.vue # 分类管理（增删改 / 菜品数量统计）
         ├─ MyUsers.vue      # 用户管理（账号、角色、启用状态）
         └─ MySettings.vue   # 系统设置（表单 + 保存 / 恢复默认）
```

## 路由

| 路径 | 页面 | 说明 |
| --- | --- | --- |
| `/#/login` | Login.vue | 登录页 |
| `/#/home/dashboard` | MyDashboard.vue | 数据概览（/home 默认页） |
| `/#/home/dishes` | MyDishes.vue | 菜品管理 |
| `/#/home/categories` | MyCategories.vue | 分类管理 |
| `/#/home/users` | MyUsers.vue | 用户管理 |
| `/#/home/settings` | MySettings.vue | 系统设置 |

守卫：`router.beforeEach` 检查 `localStorage.token`，没有 token 一律跳 `/#/login`。

## 视觉风格

暗色「终端 / 控制台」风格，和前台奶油色完全不同：

- 背景 `#0B0E10`，面板 `#11161A`，边框 `#27313A`
- 主色琥珀金 `#F5A524`（覆盖 Element Plus 的 `--el-color-primary`）
- 等宽字体用于编号、英文标签、数字
- 小圆角（4px）、网格背景、琥珀色直角装饰、状态呼吸灯

## 以后接入数据库时改哪里

| 现在 | 以后 |
| --- | --- |
| `mock/data.js` 的 `dishes / categories / users / settingList` | 换成 `axios` 请求接口，在页面 `onMounted` 里拉取 |
| `MyDishes.vue` 的 `submit()` / `onDelete()` 直接改数组 | 改成 `POST /api/dishes`、`PUT /api/dishes/:id`、`DELETE /api/dishes/:id`，成功后重新拉列表 |
| `MyCategories.vue` / `MyUsers.vue` 同理 | 对应接口增删改查 |
| `Login.vue` 里写死的 `admin / 123456` | `POST /api/admin/login`，把返回的 token 存入 `localStorage` |
| 路由守卫读取 `localStorage.token` | 保持不变（可再加 token 过期判断） |
