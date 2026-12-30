# 一日食光 · 管理后台

> 前台项目在 `../food_dictionary`（`http://localhost:5173`），这里是对应的**管理后台**（独立项目，`http://localhost:5174`）。
> 已接入后端接口（Express + MySQL，数据库 `food_dictionary`，后端默认端口 3000）：前台「上传食谱」提交后进入后台「食谱审核」，审核通过才会写入菜品库；前台新增的字典选项进入后台「字典管理」审核，通过后才会在前台筛选与智能推荐里生效。图片、菜品、用户、设置等操作都实时写入 MySQL。后台请求同样走相对路径 `/api`、`/uploads`，由 Vite 代理转发，不写死 localhost。

## 运行

```bash
npm install
npm run dev      # 开发：http://localhost:5174（同时监听局域网，其他设备用 http://你的局域网IP:5174）
npm run build    # 打包到 dist/
npm run preview  # 预览打包结果：http://localhost:4174（同样带 /api、/uploads 代理）
```

- 默认地址 `http://localhost:5174/`，端口已在 `vite.config.js` 中固定并 `strictPort: true`（被占用会直接报错，不会悄悄换端口）。  
- 开发/预览时 Vite 会把 `/api`、`/uploads` 代理到 `http://localhost:3000`，局域网内使用 `http://你的IP:5174` 也是同源请求；生产环境用 Nginx 同源反代，或两种前后端分开部署时用 `.env.production` 的 `VITE_API_BASE_URL` 覆盖地址。  
- 登录账号：`admin`　密码：`123456`

## 技术栈

| 技术 | 说明 |
| --- | --- |
| Vue 3 | `<script setup>` 组合式 API |
| Vite | 开发服务器 / 构建 |
| vue-router 4 | hash 路由、嵌套路由（/home 布局 + 子页面）、登录守卫 |
| Element Plus | 表格、表单、弹窗、菜单、开关、消息提示、图标（暗色主题） |
| Axios | `utils/request.js` 统一请求后端（自动带后台 token、401 跳登录、错误提示） |
| 纯 CSS | 终端风格布局、配色变量覆盖、登录页装饰 |

## 目录结构（参考 manager-system 的后台架构）

```
manner-system
├─ index.html                # <html class="dark"> 启用暗色主题
├─ package.json
├─ vite.config.js
└─ src
   ├─ main.js                # 入口：Element Plus / 暗色变量 / 图标 / 路由
   ├─ App.vue                # <RouterView />
   ├─ router.js              # 路由表 + 登录守卫
   ├─ style.css              # 全局样式 + Element Plus 主题变量覆盖
   ├─ mock/data.js           # 界面常量：字典维度、推荐角色等；另保留旧静态数组，仅被已停用的遗留页面 MyCategories.vue 引用
   ├─ api/index.js           # 后台接口封装（登录、概览、菜品、字典、食谱审核、管理员、前台用户、设置）
   ├─ utils/adminAuth.js     # 后台登录态：token 与当前管理员信息的存取、角色判断（super_admin / editor）
   ├─ utils/request.js       # Axios 实例 + token 拦截器 + 响应拆包
   ├─ utils/normalize.js     # 后端返回字段 → 页面展示字段整理
   ├─ utils/url.js           # 后端静态资源 /uploads 地址拼接
   ├─ utils/image.js         # 本地选图校验 + canvas 压缩成 webp DataURL（最长边 1200px、约 200KB 内，不支持时回退 jpeg）；ImageUploader 转成 File 后上传到后端
   ├─ utils/emojiIcons.js    # emoji 关键字 → 本地 SVG 图标映射（预设列表、码点转换、回退图标）
   ├─ public/icons/emoji/    # 本地 SVG 图标（文件名 = emoji 码点），与前台共用同一套图标
   └─ components
      ├─ Login.vue           # 登录页
      ├─ Home.vue            # 后台布局：头部 + 左侧菜单 + router-view
      ├─ ImageUploader.vue   # 「添加图片」组件：选图预览 / 更换 / 移除（菜品管理弹窗使用）
      ├─ EmojiIcon.vue       # 本地 SVG 图标组件：数据里的 emoji 关键字 → public/icons/emoji/*.svg
      └─ subcomponents
         ├─ MyHeader.vue     # 顶部栏（当前页面名 / 退出登录）
         ├─ MyAside.vue      # 左侧菜单（el-menu router 模式）
         ├─ MyDashboard.vue  # 数据概览（统计卡片 + 分类分布 + 最新菜品）
         ├─ MyDishes.vue     # 菜品管理（搜索 / 筛选 / 分页 / 增删改 / 上下架）
         ├─ MyRecipeAudit.vue # 食谱审核（搜索 / 状态筛选 / 查看详情 / 通过 / 驳回 / 删除）
         ├─ MyDictionary.vue # 字典管理（五维度字典 + 审核 / 启停 / 编辑 / 新增 / 删除）
         ├─ MyCategories.vue # 旧分类管理（路由已重定向到字典管理）
         ├─ MyUsers.vue      # 管理员管理（后台管理员账号、角色、启用状态）
         ├─ MyAppUsers.vue   # 前台用户（前台注册用户列表、搜索、启用/禁用、查看上传的食谱、删除用户）
         └─ MySettings.vue   # 系统设置（4 项设置表单 + 保存）
```

## 路由

| 路径 | 页面 | 说明 |
| --- | --- | --- |
| `/#/login` | Login.vue | 登录页 |
| `/#/home/dashboard` | MyDashboard.vue | 数据概览（/home 默认页） |
| `/#/home/dishes` | MyDishes.vue | 菜品管理 |
| `/#/home/recipe-audit` | MyRecipeAudit.vue | 食谱审核（待审核 / 已通过 / 已驳回） |
| `/#/home/dictionary` | MyDictionary.vue | 字典管理（分类 / 口味 / 菜品类型 / 主要食材 / 适用场景） |
| `/#/home/categories` | 重定向到 `/home/dictionary` | 旧分类管理入口 |
| `/#/home/users` | MyUsers.vue | 管理员管理（后台管理员账号） |
| `/#/home/app-users` | MyAppUsers.vue | 前台用户（前台注册用户） |
| `/#/home/settings` | MySettings.vue | 系统设置 |

守卫：`router.beforeEach` 检查 `localStorage.token`，没有 token 一律跳 `/#/login`。

## 视觉风格

暗色「终端 / 控制台」风格，和前台奶油色完全不同：

- 背景 `#0B0E10`，面板 `#11161A`，边框 `#27313A`
- 主色琥珀金 `#F5A524`（覆盖 Element Plus 的 `--el-color-primary`）
- 等宽字体用于编号、英文标签、数字
- 小圆角（4px）、网格背景、琥珀色直角装饰、状态呼吸灯

## 菜品图片与图标

- 菜品管理的新增/编辑弹窗里，「菜品图片」点击「添加图片」选本地图片（jpg / png / webp），浏览器先校验大小（上限读自后台「系统设置」的 uploadLimit，默认 10MB）并压缩成 webp（最长边 1200px），再通过 `POST /api/upload/image` 上传到后端 `uploads/`，表单只保存返回的 `/uploads/...` 路径；支持预览、更换、移除。
- 图标由原来的 emoji 输入框改成**本地 SVG 图标选择网格**（13 个：餐具盘回退图标 + 12 个菜品预设）。数据里的 `emoji` 字段仍是 emoji 关键字字符串，显示时由 `EmojiIcon.vue` 映射到 `public/icons/emoji/<码点>.svg`，不依赖系统 emoji 字体；菜品列表、最新菜品、食谱审核列表与详情、小贴士灯泡、图片上传占位都已使用本地 SVG，未知 emoji 回退到 `1f37d.svg` 餐具盘。

## 食谱审核

- 入口：左侧菜单「食谱审核」（`/#/home/recipe-audit`），数据来自后端 `GET /api/admin/recipes`（数据库 `recipe_submission`，待审核 / 已通过 / 已驳回）。
- 如果食谱中引用的「＋ 自定义」字典选项还没在「字典管理」里通过审核，点击「通过」时后端会拒绝并返回提示，页面会弹窗询问是否立即前往「字典管理」审核对应选项。
- 列表：支持按食谱名 / 提交人搜索、按状态筛选、分页；顶部统计待审核 / 已通过 / 已驳回数量。
- 查看详情弹窗：完整展示食谱的基本信息（口味、类型、辣度、难度、场景、主要食材）、所需食材、烹饪步骤（带序号）、小贴士，以及已驳回时的驳回原因。
- 操作：**通过**（二次确认 → `POST /api/admin/recipes/:id/approve`，后端在一个事务里写入 `dish` 及各类关联表、烹饪步骤/小贴士，并上架） / **驳回**（必填原因 → `POST /api/admin/recipes/:id/reject`，写回 `reject_reason`） / **删除**（二次确认 → `DELETE /api/admin/recipes/:id`，删除投稿及审核记录；待审核、已驳回、已通过但对应菜品已被删除的投稿可删除；已通过且菜品仍存在时按钮禁用并提示需先在「菜品管理」删除对应菜品）；前台「个人中心 → 我的食谱」会显示对应状态与驳回原因。

## 字典管理

- 入口：左侧菜单「字典管理」（`/#/home/dictionary`，旧的 `/home/categories` 会重定向到这里）。
- 五个维度 tab：分类、口味、菜品类型、主要食材、适用场景；每个 tab 带待审核数量角标。
- 顶部统计：待审核 / 已通过 / 已驳回 / 已停用 数量（来自 `GET /api/admin/dictionaries`，数据库 `dictionary_item`）。
- 列表：支持按名称/说明/提交人/驳回原因搜索、按状态筛选、分页；分类显示菜品数量，菜品类型显示**推荐角色**（主食/荤菜/素菜/汤品/甜品/其他），主要食材显示**海鲜标记**，驳回项显示红色驳回原因。
- 操作：待审核 → 通过 / 驳回（必填原因）/ 编辑 / 删除；已通过 → 编辑 / 停用 / 删除；已停用 → 编辑 / 启用 / 删除；已驳回 → 删除。点击「删除」会先弹出该选项关联的菜品列表：存在关联菜品时不允许删除，需要先到「菜品管理」删除这些菜品；没有关联菜品时确认后即可删除。新增与编辑弹窗可填写名称、排序、说明，菜品类型必须选择推荐角色，主要食材可勾选是否为海鲜。
- 前台用户在上传页「＋ 自定义」新增的选项写入 `dictionary_item`（pending），提交食谱时可以先带着这些 `pending` 选项一起提交；但审核通过食谱前，必须先在「字典管理」里审核通过相关选项。通过后它们会出现在前台的筛选、推荐和上传页可选项里。
- 前台用户管理（`/#/home/app-users`）：可查看、启用/禁用、删除前台注册用户；删除用户会一并删除其投稿记录（含审核记录）、点赞/收藏/浏览记录，**审核通过的菜品会保留**（`dish.source_submission_id` 置空）。

## 系统设置（4 项）

- 后台设置页与接口只保留 4 项真实生效设置：站点名称 `siteName`、首页标语 `slogan`、前台显示热量 `showKcal`、图片大小上限 `uploadLimit`（1~20MB）。
- 保存后：前台会通过 `GET /api/settings` 读取并渲染站点名称/首页标语/热量开关（前台启动、切换路由或切回标签页时重新拉取，不需要整页刷新）；上传接口按 `uploadLimit` 限制图片大小。

## 接口对接说明

- 所有页面通过 `src/api/index.js` 调用后端 `/api/admin/*`；后台 token 存在 `localStorage.token`，请求头 `Authorization: Bearer <token>`，401 时清 token 并跳回登录页。
- 管理员账号来自 `admin_user` 表（初始 admin / editor / guest，密码 123456）；`MyUsers.vue` 可新增/编辑/重置密码/禁用/删除管理员，写操作仅 `super_admin` 可执行。
- `MyAppUsers.vue` 对应前台注册用户（`app_user` 表），只查看、启用/禁用、查看其上传的食谱，不管理后台管理员。
- `MyCategories.vue` 是早期静态分类页的保留文件，路由已重定向到「字典管理」，页面不再使用。
