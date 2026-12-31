# 一日食光 · 前台（Food_Dictionary）

一个用 **Vue 3 + Vue Router + Pinia + Element Plus + Axios** 写的菜品浏览网站：注册登录后可以看首页轮播、智能推荐随机抽菜（三菜一汤 / 外卖）、按口味找菜（全部餐食）、点击菜品卡片查看烹饪教学，并支持菜品点赞 / 收藏 / 浏览记录、上传自己的食谱（进入 manner-system 后台审核）、自定义分类/口味/菜品类型等选项，以及修改头像昵称的个人中心。

> 数据来自 `../backend` 的 Express 接口（默认端口 3000）和 MySQL（`food_dictionary`，端口 3306），不再使用静态 JSON 或 localStorage 演示数据。前端请求一律走相对路径 `/api`、`/uploads`，由 Vite 代理（开发/预览）或 Nginx 反向代理（部署）转发到后端，代码里不写死 localhost。

## 启动

```bash
# 先启动后端（见 ../backend/README.md，默认端口 3000、MySQL 3306）
npm install
npm run dev      # 开发：http://localhost:5173（同时监听局域网，其他设备用 http://你的局域网IP:5173）
npm run build    # 打包到 dist/
npm run preview  # 预览打包结果：http://localhost:4173（同样带 /api、/uploads 代理）
```

- 开发/预览时 Vite 会把 `/api`、`/uploads` 代理到 `http://localhost:3000`（见 `vite.config.js`），所以局域网内其他设备用 `http://你的IP:5173` 访问也是同源请求，不需要配置 CORS 或改前端代码。
- 前后端分别部署在不同域名时，在项目根目录 `.env.production` 写 `VITE_API_BASE_URL=https://api.你的域名`（默认留空 = 相对路径）。
- 生产环境用 Nginx 同源转发即可：`/api/`、`/uploads/` 反代到后端 `127.0.0.1:3000`，其余交给 `dist/` 静态文件。

初始演示账号（来自 `../backend/sql/food_dictionary_init.sql`）：`admin / 123456`、`cooper / 123456`，也可在登录页注册新账号（密保问题用于找回密码）。

后台管理地址：`http://localhost:5174`（见 `../manner-system/README.md`，管理员 admin / 123456）。

## 技术栈

| 技术 | 用在哪 |
| --- | --- |
| Vue 3 (`<script setup>`) | 全部组件 |
| Vue Router 4 | 登录 / 注册 / 忘记密码 / 主站布局 + 子页面（首页、智能推荐、全部餐食、上传食谱、个人中心），路由守卫做登录校验 |
| Pinia | `stores/user.js` 登录与个人资料、`stores/dish.js` 菜品数据、`stores/filter.js` 筛选条件、`stores/interaction.js` 点赞/收藏/浏览记录、`stores/recipe.js` 我的食谱、`stores/dictionary.js` 动态字典、`stores/settings.js` 站点设置 |
| Element Plus | 按钮、输入框、卡片、标签、分段器、弹窗、空状态、加载遮罩等 |
| Axios | `utils/request.js` 统一封装（Bearer token、错误提示、响应拆包）；`api/*.js` 对应认证、字典、菜品、互动、食谱、上传、设置接口 |

## 目录结构

```
src/
├── api/
│   ├── auth.js            # 登录 / 注册 / 密保 / 资料 / 用户名 / 密码
│   ├── dictionary.js      # 字典读取 / 我的待审项 / 自定义新增
│   ├── dish.js            # 菜品列表与详情
│   ├── interaction.js     # 点赞 / 收藏 / 浏览记录
│   ├── recipe.js          # 食谱投稿：提交 / 我的食谱 / 详情 / 修改 / 删除
│   ├── settings.js        # 站点设置（siteName / slogan / showKcal / uploadLimit）
│   └── upload.js          # 图片上传（multipart/form-data）
├── utils/
│   ├── request.js         # Axios 实例 + 拦截器
│   ├── url.js             # 后端地址（默认留空 = 相对路径，可用 VITE_API_BASE_URL 覆盖）与 /uploads 资源 URL 拼接
│   ├── normalize.js       # 后端数据 → 前端组件字段整理
│   ├── avatar.js          # 预设头像关键字（emoji 字符串）与头像类型判断
│   ├── emojiIcons.js      # emoji 关键字 → 本地 SVG 图标映射
│   └── image.js           # 本地选图校验 + 压缩成 webp（≤1200px、约 200KB；不支持 webp 时回退 jpeg）
├── stores/
│   ├── user.js            # 登录状态、token、个人资料、改密/改名/密保重置（接口）
│   ├── dish.js            # 已上架菜品（GET /api/dishes）
│   ├── filter.js          # 全部餐食的筛选条件与本地筛选结果
│   ├── interaction.js     # 点赞 / 收藏 / 浏览记录（GET /api/interactions/me 等）
│   ├── recipe.js          # 我上传的食谱（GET /api/recipes/mine）
│   ├── dictionary.js      # 动态字典：只拉取已通过选项；自定义新增进入待审核
│   └── settings.js        # 站点设置（GET /api/settings）
├── data/
│   ├── dictionary.js      # 字典维度/种子/推荐角色/海鲜关键词等常量
│   ├── options.js         # 难度/排序等固定选项（由 dictionary.js 种子派生）
│   └── securityQuestions.js # 注册时可选的密保问题
├── components/
│   ├── Home.vue           # 主站布局：顶栏 + 子页面出口 + 底部文案
│   ├── index.vue          # 首页：轮播 + 分类 + 菜品卡片
│   ├── AllDishes.vue      # 全部餐食：多维度筛选 + 点击卡片看教学
│   ├── DishCard.vue       # 菜品卡片（含点赞 / 收藏按钮，可按需隐藏按钮）
│   ├── DishTutorial.vue   # 烹饪教学弹窗（食材/步骤/贴士，打开时记录浏览）
│   ├── Login.vue          # 登录页（含加载动画、注册与忘记密码入口）
│   ├── Register.vue       # 注册页：账号/昵称/密码/密保问题/答案
│   ├── ForgotPassword.vue # 忘记密码：用户名 → 密保问题 → 重置密码
│   ├── Recommend.vue      # 智能推荐：三菜一汤 / 外卖随机抽菜
│   ├── UploadRecipe.vue   # 上传 / 编辑食谱：基本信息、所需食材、动态步骤、小贴士、自定义选项
│   ├── ImageUploader.vue  # 「添加图片」组件：选图预览 / 更换 / 移除（压缩后调用上传接口）
│   ├── EmojiIcon.vue      # 本地 SVG 图标组件：数据里的 emoji 关键字 → public/icons/emoji/*.svg
│   ├── OptionAdder.vue    # 「＋ 自定义」组件：新增待审核字典选项（可填说明）
│   └── Profile.vue        # 个人中心：资料/改密改名 + 点赞/收藏/浏览记录/我的食谱
├── App.vue
├── router.js              # 路由表 + 登录守卫
├── main.js                # 注册 Pinia / Router / Element Plus + 启动时加载设置与字典
└── style.css              # 全局样式 + Element Plus 主题变量

public/icons/emoji/        # 本地 SVG 图标（文件名 = emoji 码点，如 1f357.svg）
docs/dish-attributes.md    # 菜品属性清单（字段/枚举/18 道初始菜品关键属性）
```

## 本地 SVG 图标（兼容性说明）

- 菜品/头像数据里的 `emoji` 字符串（如 `'🍗'`、`'👤'`）只作为**图标关键字**保存，界面不直接渲染 emoji 字符，而是由 `EmojiIcon.vue` 按 Unicode 码点映射到 `public/icons/emoji/<码点>.svg`，Win7 等没有彩色 emoji 字体的系统也能统一显示。
- 预设图标：头像 12 个（`utils/avatar.js`）、菜品 12 个（`utils/emojiIcons.js`）；点赞、灯泡、图片占位也使用本地 SVG。未知 emoji 回退到 `1f37d.svg`。

## 智能推荐规则（Recommend.vue）

- 按菜品类型的**推荐角色** `slot` 区分，而不是写死类型名（后台字典新增的类型选好角色即可参与推荐）：
  - **三菜一汤**：1 道汤（soup）+ 3 道菜（meat / veg / staple，尽量至少一荤一素），整桌共享，总价=各菜参考价之和。
  - **外卖**：1 份主食（staple）+ 1 份配菜（meat / veg / other），每人一份，总价=（主食+配菜）× 人数。
- 可选限制：人数（1~10）、整单预算、最长时长（每道菜耗时都不超）。
- 忌口：不要辣（`spicy > 0`）、不要海鲜（主要食材含海鲜标记，或所需食材/菜名含鱼虾蟹贝等关键词）、不吃某食材、不吃某道菜。
- 口味偏好：加权随机，符合偏好的菜权重更高，只影响概率不强制。
- 抽到的菜品卡片可点击查看烹饪教学。

## 数据与筛选规则

- 菜品数据通过 Axios 请求后端 `GET /api/dishes`（返回 `{ code, message, data: { items, total, page, pageSize } }`，仅已上架菜品）。
- 首页分类、全部餐食筛选、智能推荐、上传页的候选项都来自后端动态字典（`GET /api/dictionaries`，仅 `approved`）；用户在上传页新增的自定义选项调用 `POST /api/dictionaries/custom` 进入 `pending`，只在自己的表单里显示「待审」并可勾选。提交食谱时可以带上 `pending` 选项（2026-12-30 起不再拦截提交）；但后台审核食谱时，所引用的字典选项必须已经在「字典管理」通过审核，否则审核会被拒绝并提示先处理字典。
- 「全部餐食」筛选规则：分类多选（满足任一即可）、口味单选、菜品类型单选、食材多选（需同时包含）、场景多选（满足任一即可）、难度单选；筛选行之间是「与」关系。关键词搜索支持菜名、标签、食材、口味、菜品类型、分类、场景；并支持排序。筛选在前端基于已加载的已上架菜品完成。后台「字典管理」通过自定义选项后，前台切换页面或回到标签页会自动刷新字典选项。
- 点击菜品卡片弹出 `DishTutorial` 教学弹窗（所需食材、烹饪步骤、小贴士），同时调用接口记录浏览历史。

## 上传食谱与审核流程

- 入口：顶栏「上传食谱」，或「个人中心 → 我的食谱 → 上传新食谱 / 上传我的食谱」。
- 表单：基本信息（名称、图标、分类、口味、菜品类型、主要食材、场景、难度、辣度、标签、热量、耗时、参考价格、角标、菜品图片）、所需食材（多行「食材 + 用量」）、烹饪步骤（自定义添加/删除/上下移动）、小贴士（多条）。
- 菜品图片：点击「添加图片」在本地选图（jpg / png / webp），前端校验大小（上限来自后台系统设置 `uploadLimit`，默认 10MB）并压缩为 webp（≤1200px、约 200KB，不支持时回退 jpeg），调用 `POST /api/upload/image`（multipart，`file` 字段）上传到后端 `uploads/`，提交食谱时只传返回的文件路径（如 `/uploads/202612/xxx.webp`）；留空则显示所选本地 SVG 图标。
- 提交调用 `POST /api/recipes`（需登录），后端允许引用的字典项为 `approved` 或 `pending`（但 `rejected` / `disabled` 仍会被拒绝），保存为 `recipe_submission`（pending）并返回；「个人中心 → 我的食谱」调用 `GET /api/recipes/mine` 展示状态（待审核 / 已通过 / 已驳回）、提交时间、驳回原因、编辑、删除（已通过的不能编辑/删除）。编辑后重新提交会重置为待审核。后台审核通过时才会再次校验字典项是否全部 `approved`，未通过会提示先去「字典管理」处理。
- 管理员在后台「食谱审核」通过后，后端把食谱写入菜品库并记录关联的分类/口味/类型/食材/场景/食材清单/步骤/小贴士，前台「全部餐食」「首页」刷新即可看到新菜。

## 个人中心与互动

- 入口：顶栏右上角「头像 + 昵称」点击进入 `/home/profile`。
- 昵称修改（1~12 字）、头像更换（12 个本地 SVG 头像或上传本地图片经上传接口保存 URL）、修改用户名（2~16 位中文/字母/数字/下划线，需输入当前密码）、修改密码（需原密码，至少 6 位）全部调用 `/api/auth/*` 接口。
- 点赞 / 收藏：每张菜品卡片切换点赞/收藏，调用后端接口并写入 `user_like` / `user_favorite`。
- 浏览记录：打开烹饪教学弹窗时调用 `POST /api/interactions/history`，同一道菜去重并置顶，最多保留最近 10 条；可一键清空。
- 个人中心四个 Tab：点赞、收藏、浏览记录、我的食谱。未审核通过的食谱卡片不显示点赞/收藏按钮。

## 登录、注册与找回密码

- 入口：登录页底部「还没有账号？点这里注册」/「忘记密码」，路由 `/register`、`/forgot`（未登录可访问）。
- 注册（`Register.vue`）必填：账号（2~16 位中文/字母/数字/下划线，用于登录）、昵称（1~12 字，显示在页面上）、密码（至少 6 位）与确认密码、密保问题（预设或自定义，后端上限 50 字）、密保答案（页面输入上限 30 字）；调用 `POST /api/auth/register` 写入 `app_user`，密码与密保答案由后端 bcrypt 加密保存。
- 忘记密码（`ForgotPassword.vue`）两步：输入用户名 → `GET /api/auth/password-question` 返回密保问题；回答答案（去首尾空格、忽略大小写）+ 设置新密码 → `POST /api/auth/reset-password`。
- 初始账号 `admin / 123456` 的密保问题为「你最喜欢的菜是什么？」，`cooper / 123456` 的密保问题为「你的生日是几月几号？」（密保答案以数据库中的 bcrypt 哈希为准，注册时自行设置的答案请牢记）。

## 站点设置（后台可改，前台自动同步）

- 后台「系统设置」只保留 4 项：站点名称、首页标语、前台显示热量、图片大小上限（MB）。
- 前台启动时调用 `GET /api/settings`：站点名称显示在顶栏 logo，首页标语显示在首页大标题，前台显示热量开关控制菜品卡片是否显示热量，上传图片大小上限用于选图校验与提示。
- 之后每次路由切换或切回标签页时也会重新拉取设置，所以后台保存后，前台切换页面或切回标签页即可看到变化（无需整页刷新，也不是推送式实时）。

## 说明

- 所有接口统一走相对前缀 `/api`（开发时由 Vite 代理到后端 3000 端口，部署时由 Nginx 反代或 `VITE_API_BASE_URL` 指定），返回格式 `{ code, message, data }`；请求拦截器自动带上 `Authorization: Bearer <token>`（前台与后台 token 互相隔离）。
- 数据库设计见 `../backend/docs/database-design.md`，后端接口见 `../backend/README.md`。
