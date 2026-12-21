# 一日食光 · Food Dictionary

> 一个集菜品检索、随机配餐、烹饪教学、食谱投稿与后台审核于一体的全栈菜品网站。

<p align="center">
  <img src="docs/screenshots/front-home.png" alt="一日食光首页" width="900" />
  <br />
  <sub>前台首页 · 轮播 + 动态分类 + 菜品卡片</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-42b883?logo=vue.js&logoColor=white" alt="Vue 3" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Pinia-4-ffd859?logo=pinia&logoColor=black" alt="Pinia" />
  <img src="https://img.shields.io/badge/Element%20Plus-2.14-409EFF" alt="Element Plus" />
  <img src="https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MySQL-5.7-4479A1?logo=mysql&logoColor=white" alt="MySQL" />
</p>

## 项目简介

**一日食光（Food Dictionary）** 是一个前后端分离的全栈 Web 项目：

- **前台**（`food_dictionary`）：面向普通用户，负责注册登录、浏览菜品、智能抽菜、查看烹饪教学、点赞收藏、上传自己的食谱。
- **后台**（`manner-system`）：面向管理员，负责菜品管理、食谱审核、动态字典维护、用户管理、数据概览与系统设置。
- **后端**（`backend`）：Express REST API + MySQL 数据库，负责账号认证、业务数据、图片上传与权限校验。

项目比较完整地走通了一条业务链路：

> 用户注册登录 → 浏览/筛选菜品 → 点开教学 → 点赞收藏 → 上传食谱（图片 + 食材 + 步骤 + 小贴士，可自定义新分类/口味/菜品类型/食材/场景）→ 后台审核 → 通过后自动写入菜品库并上架 → 前台立即可见。

## ✨ 功能特性

### 前台（用户端）

- **账号体系**
  - 注册：独立填写账号、昵称，并设置密保问题与答案；登录后顶栏、个人中心、上传页都显示昵称。
  - 登录与退出：JWT 登录，登录页带加载进度动画；路由守卫拦截未登录访问。
  - 找回密码：两步流程（输入账号 → 回答密保问题并重置新密码）。
  - 个人中心：修改昵称、更换头像（12 个本地 SVG 头像或上传本地图片压缩）、修改用户名校验原密码、修改密码需验证原密码。
- **首页**：双轮播图、按分类切换菜品、顶部站点名称与首页标语来自后台系统设置。
- **智能推荐**
  - 两种随机模式：**三菜一汤** / **外卖**。
  - 可选约束：人数、整单预算、最长耗时、口味偏好（加权）、忌口（不要辣、不要海鲜、不吃某些食材、不吃某道菜）。
  - 按菜品的「推荐角色」（主食 / 荤菜 / 素菜 / 汤品 / 甜品 / 其他）组队；支持「换一批」；没有可用组合时给出提示。
- **全部餐食**
  - 多维筛选：口味（单选）、食材（多选，必须同时包含）、场景（多选，满足任一）、难度（单选）、关键词搜索、排序（默认 / 热量 / 耗时）。
  - 显示当前生效的筛选标签、结果数量、清空筛选；点击菜品卡片打开烹饪教学。
- **烹饪教学**：弹窗展示所需食材、带序号和连线的烹饪步骤、小贴士；打开即记录浏览历史（未登录会提示）。
- **点赞 / 收藏 / 浏览记录**：数据持久化到数据库，个人中心统一查看（历史最多保留 10 条）。
- **上传食谱**
  - 基本信息：名称、图标（13 个本地 SVG 菜品图标）、分类、口味、菜品类型、主要食材、适用场景、难度、辣度、标签、热量、耗时、参考价、角标、图片。
  - 分类 / 口味 / 菜品类型 / 主要食材 / 适用场景五个维度都支持「＋ 自定义」：新增先进入「待审核」并可直接用于当前表单；提交后由后台审核，通过后才能在筛选和推荐里出现。
  - 所需食材：可自定义添加/删除多行（食材名称 + 用量）。
  - 烹饪步骤：可自定义添加/删除，并支持上移/下移调整顺序（至少一步）。
  - 小贴士：可添加/删除多条。
  - 图片上传：jpg / png / webp，压缩到展示图后上传到后端 `/api/upload/image`（大小上限由系统设置控制）。
  - 我的食谱：查看「待审核 / 已通过 / 已驳回」状态和驳回原因；可编辑重新提交、删除。
- **界面与体验**：暖色奶油风主题、Element Plus 深度定制、全部图标使用**本地 SVG**（不依赖系统 emoji 字体，避免不同电脑显示不一致），支持移动端响应式。

### 后台（管理端）

- **登录与角色**：JWT 登录；管理员角色分 `super_admin`（超级管理员）/ `editor`（内容运营）/ `guest`（只读访客），不同角色接口权限不同。
- **数据概览**：真实统计菜品总数、已上架数、分类数、后台账号数、分类分布、最新菜品、待审核食谱数、待审核字典项数等。
- **菜品管理**：搜索、按分类筛选、分页、新增/编辑（与上传食谱字段一致，含所需食材/步骤/小贴士/图片上传）、删除、上下架开关。
- **食谱审核**：列表搜索、按状态筛选、查看完整详情（基本信息、所需食材、烹饪步骤、小贴士）、**通过**或**驳回（必填原因）**；通过后在同一个事务里写入菜品库并上架，驳回原因会回显到用户「我的食谱」。
- **字典管理**：统一管理分类 / 口味 / 菜品类型 / 主要食材 / 适用场景五个维度；支持搜索、状态筛选、新增、编辑、删除（仅已驳回项）、通过、驳回（填写原因）、启用、停用。菜品类型维护「推荐角色」，主要食材维护「海鲜标记」（影响「不要海鲜」忌口）。
- **管理员管理**：新增、编辑显示名/角色/状态、重置密码、删除；不能删除或禁用当前登录账号，不能删除最后一个超级管理员。
- **前台用户管理**：搜索、按状态筛选、查看用户资料与上传的食谱、启用/禁用账号（禁用后无法登录）。
- **系统设置**：4 项真实生效配置 —— 站点名称、首页标语、前台显示热量、图片大小上限（1~20MB）。
- **界面**：暗色「终端/控制台」风格，网格背景、琥珀色强调色，与前台形成视觉区分。

### 后端与数据库

- **Express REST API**：JWT（前台用户 / 后台管理员两套）、bcrypt 密码哈希、multer 图片上传、统一错误处理与响应格式。
- **动态字典模型**：菜品属性由 `dictionary_item` 统一维护，前台/后台读取实时数据；用户新增字典项进入 `pending`，审核通过后 `approved` 才进入筛选、上传选项与推荐规则。
- **食谱审核事务**：审核通过时创建菜品、分类/食材/场景/标签关联、所需食材、步骤、小贴士，并更新投稿状态与审核人。
- **图片上传**：先上传获得 URL，再随食谱/头像/菜品提交；文件保存在 `backend/uploads/YYYYMM/`，通过 `/uploads/...` 访问；压缩在浏览器端用 Canvas 完成。
- **数据库**：MySQL 5.7 兼容（未使用 8.0 专属语法），`utf8mb4`，共 17 张表；`init.sql` 自带 41 项字典（含待审/驳回/停用示例）、16 道菜品（含烹饪教学）、5 条演示审核投稿、3 个后台账号、前台演示账号与演示互动数据。

## 🏗 系统架构

```mermaid
flowchart LR
    U[浏览器 / 移动端] -->|http://IP:5173| F["前台 food_dictionary<br/>Vue 3 + Pinia + Element Plus"]
    U -->|http://IP:5174| A["后台 manner-system<br/>Vue 3 + Element Plus 暗色终端风"]
    F -->|"/api、/uploads（Vite 代理）"| B["Express API :3000"]
    A -->|"/api、/uploads（Vite 代理）"| B
    B -->|mysql2 :3308| D[("MySQL 5.7<br/>food_dictionary")]
    B --> S["uploads/ 本地图片目录"]
```

> 两个前端在开发环境中都通过 Vite 代理访问 `/api` 和 `/uploads`，因此**同源、不涉及 CORS**；也支持部署时把前端 dist 和 `/api`、`/uploads` 放到 Nginx 同一域名下。

### 核心业务流转

```text
注册/登录 ──► 浏览菜品（首页 / 全部餐食 / 智能推荐）
                  │
                  ├─► 查看烹饪教学（记录浏览历史）
                  ├─► 点赞 / 收藏
                  └─► 上传食谱（图片先上传拿 URL）
                          │
                          ▼
                     recipe_submission（待审核）
                          │
          后台审核 ──► 驳回（必填原因）──► 用户可在「我的食谱」看到原因并编辑重提
                          │
                          └─► 通过（事务）
                                 ├─► 写入 dish + 分类/食材/场景/标签/材料/步骤/贴士
                                 └─► 菜品上架，前台餐食列表 / 详情立即可见
```

## 🧱 技术栈

| 层次 | 技术 |
| --- | --- |
| 前台框架 | Vue 3（`<script setup>`）、Vue Router 4、Pinia、Vite 6 |
| 前台 UI / 请求 | Element Plus、Axios、原生 CSS（主题变量定制） |
| 后台管理 | Vue 3、Vue Router 4、Element Plus、Axios、Vite 6 |
| 后端 | Node.js（≥ 18）、Express 4、mysql2、jsonwebtoken、bcryptjs、multer、cors、dotenv |
| 数据库 | MySQL 5.7（phpStudy 环境，默认端口 3308，可配置） |
| 图片处理 | 浏览器端 Canvas 压缩（WebP / JPEG）+ 服务端 Multer 上传 |

## 🗄 数据库设计

- 数据库名：`food_dictionary`，字符集 `utf8mb4` / `utf8mb4_general_ci`，InnoDB。
- 主要表（共 17 张）：
  - 账号：`admin_user`（后台管理员）、`app_user`（前台用户，含昵称、头像、密保问题/答案、状态）
  - 字典与菜品：`dictionary_item`、`tag`、`dish`、`dish_category`、`dish_ingredient`、`dish_scene`、`dish_tag`、`dish_material`、`dish_step`、`dish_tip`
  - 投稿与审核：`recipe_submission`（记录投稿字段、状态、驳回原因、审核人/时间、通过后生成的菜品 ID）
  - 用户互动：`user_like`、`user_favorite`、`user_browse_history`
  - 系统设置：`sys_setting`（4 项）
- 初始化脚本：[`Food_Dictionary/Food_Dictionary/backend/sql/init.sql`](Food_Dictionary/Food_Dictionary/backend/sql/init.sql)
  - ⚠️ 脚本会 `DROP TABLE IF EXISTS` 并在新建的库里重建所有表，**只用于开发/演示库**，不要在已有数据的库上直接执行。
  - 默认管理员：`admin / 123456`（密保答案：`番茄炒蛋`）；前台演示账号：`foodie01 / 123456`（更多演示账号见脚本注释）。
- 详细表结构与字段说明：[`database-design.md`](Food_Dictionary/Food_Dictionary/backend/docs/database-design.md)、[`dish-attributes.md`](Food_Dictionary/Food_Dictionary/food_dictionary/docs/dish-attributes.md)

## 📁 项目结构

> 仓库根目录 `E:\vue期末作业` 下的 `index.html` / `app.js` / `style.css` / `assets/` 是最初期的静态原型页面（保留作演变记录）；正式项目在 `Food_Dictionary/Food_Dictionary/` 内。根目录的 `verify-*.png` 为开发过程中的验证截图（已在 `.gitignore` 中忽略）。

```text
.
├── README.md
├── .gitignore
├── docs/
│   └── screenshots/                # README 截图
└── Food_Dictionary/
    └── Food_Dictionary/
        ├── food_dictionary/        # 前台：Vue 3 + Pinia + Element Plus + Vite
        │   ├── public/
        │   │   ├── icons/emoji/    # 33 个本地 SVG 图标（菜品/头像/表情）
        │   │   └── api/dishes.json # 初始菜品示例数据（数据库初始化也包含）
        │   ├── docs/               # 菜品属性说明
        │   └── src/
        │       ├── api/            # Axios 接口函数（auth/dictionary/dish/interaction/recipe/upload/settings）
        │       ├── components/     # 页面与组件（首页/推荐/全部餐食/上传食谱/教学/个人中心/登录注册/找回密码…）
        │       ├── stores/         # Pinia：user/dish/dictionary/filter/interaction/recipe/settings
        │       ├── utils/          # request、url、图片压缩、emoji 图标映射、数据规范化
        │       ├── data/           # 字典种子、安全问答、筛选选项
        │       ├── router.js       # 路由 + 登录守卫
        │       └── style.css       # 全局主题与 Element Plus 变量定制
        ├── manner-system/          # 后台管理端：Vue 3 + Element Plus + Vite（暗色终端风）
        │   ├── public/icons/emoji/ # 与前台相同的 33 个本地 SVG 图标
        │   └── src/
        │       ├── api/            # 后台接口统一封装
        │       ├── components/     # Login/Home/MyAside/MyHeader 及子页面
        │       ├── subcomponents/  # 数据概览、菜品、食谱审核、字典、用户、设置
        │       ├── utils/          # request、url、图片处理、数据规范化
        │       ├── router.js       # 路由 + token 守卫
        │       └── style.css       # 暗色终端风格主题
        └── backend/                # Express 后端 + SQL + 文档
            ├── src/
            │   ├── config/         # env、数据库连接池
            │   ├── middleware/     # auth（JWT 鉴权）、error、upload（Multer）
            │   ├── routes/         # 公开/用户接口 + /api/admin/* 管理接口
            │   ├── services/       # user/dish/dictionary/interaction/recipe 业务逻辑
            │   └── utils/          # 校验、响应、映射、字典工具
            ├── sql/
            │   ├── init.sql        # 建库 + 17 张表 + 演示数据
            │   ├── 001_add_app_admin.sql
            │   └── 002_simplify_settings.sql
            ├── docs/database-design.md
            ├── uploads/            # 上传图片目录（运行时生成，不入库）
            ├── .env.example
            └── README.md
```

## 🚀 快速开始

### 环境要求

- Node.js **≥ 18**（带 npm）
- MySQL **5.7+**（项目默认配置端口 **3308**，可在 `.env` 改成自己的端口，如 3306）
- 可选：Navicat / DataGrip 等数据库管理工具

### 1. 初始化数据库

先确保 MySQL 已启动。使用命令行或 Navicat 执行 [`sql/init.sql`](Food_Dictionary/Food_Dictionary/backend/sql/init.sql)（会创建 `food_dictionary` 库、17 张表并插入演示数据）：

```bash
mysql -h 127.0.0.1 -P 3308 -u root -p < Food_Dictionary/Food_Dictionary/backend/sql/init.sql
```

> 如果之前已经导入过旧版本数据库，按需执行 `sql/002_simplify_settings.sql`（仅精简系统设置项）；`init.sql` 会重建表，请先备份自己的数据。

### 2. 启动后端

```bash
cd Food_Dictionary/Food_Dictionary/backend
Copy-Item .env.example .env      # PowerShell；Linux/macOS 用 cp
# 编辑 .env，至少确认 DB_PORT、DB_USER、DB_PASSWORD 与本机 MySQL 一致
npm install
npm start                        # 默认端口 3000
```

启动后可访问 <http://localhost:3000/api/health> 确认数据库连接正常：

```json
{"code":0,"message":"ok","data":{"status":"ok","db":"connected"}}
```

### 3. 启动前台

```bash
cd Food_Dictionary/Food_Dictionary/food_dictionary
npm install
npm run dev                      # http://localhost:5173
```

### 4. 启动后台

```bash
cd Food_Dictionary/Food_Dictionary/manner-system
npm install
npm run dev                      # http://localhost:5174
```

### 5. 访问与登录

| 入口 | 地址 | 演示账号 |
| --- | --- | --- |
| 前台用户端 | <http://localhost:5173> | `foodie01 / 123456`，也可自行注册新账号（密保答案示例：`番茄炒蛋`） |
| 后台管理端 | <http://localhost:5174> | `admin / 123456`（超级管理员；另有 `editor`、`guest` 演示账号，可在「管理员管理」重置密码后使用） |
| 后端 API | <http://localhost:3000> | 健康检查：`GET /api/health` |

> **局域网/手机访问**：前端 `vite.config.js` 已配置 `host: '0.0.0.0'` 并代理 `/api`、`/uploads` 到 `127.0.0.1:3000`。其他设备用 Vite 启动日志里的 `Network: http://<你的局域网IP>:5173/`（后台 5174）访问即可；局域网 IP 由路由器 DHCP 分配，换网络后看新的 Network 地址。后端 `.env` 保持 `HOST=0.0.0.0` 即可。

### 6. 生产构建

```bash
# 三个子项目各自打包
npm run build   # food_dictionary → dist/
npm run build   # manner-system → dist/
# 后端无需打包，可用 pm2 等进程管理器运行 `node src/index.js`
```

部署到 Nginx 时，把前台的 `dist/` 作为静态站点，并将 `/api` 与 `/uploads` 反向代理到 `http://127.0.0.1:3000`（后台同样处理，可挂不同域名/端口）。若前后端完全分离部署，可在前端 `.env` 设置 `VITE_API_BASE_URL=http://后端地址:3000`，并在后端 `CORS_ORIGIN` 中配置允许的来源。

### 主要环境变量（`backend/.env`）

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 后端监听端口 |
| `HOST` | `0.0.0.0` | 监听地址（`0.0.0.0` 允许局域网访问） |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3308` | MySQL 地址与端口 |
| `DB_USER` / `DB_PASSWORD` | `root` / 空 | MySQL 账号密码 |
| `DB_NAME` | `food_dictionary` | 数据库名 |
| `JWT_SECRET` | 示例值 | **生产环境务必修改** |
| `JWT_EXPIRES_IN` | `7d` | 登录令牌有效期 |
| `CORS_ORIGIN` | 空（允许全部） | 前后端分离部署时填写允许的来源 |
| `UPLOAD_MAX_MB` | `10` | 上传大小兜底上限（系统设置里的 `uploadLimit` 会覆盖它） |

## 🔌 接口概览

| 分组 | 代表接口 |
| --- | --- |
| 健康检查 / 公开设置 | `GET /api/health`、`GET /api/settings`、`GET /api/dictionaries` |
| 前台认证 | `POST /api/auth/register`（`username` + `nickname`）、`POST /api/auth/login`、`GET /api/auth/password-question`、`POST /api/auth/reset-password`、`GET/PUT /api/auth/profile`、`POST /api/auth/change-username`、`POST /api/auth/change-password` |
| 菜品与字典 | `GET /api/dishes`、`GET /api/dishes/:id`、`POST /api/dictionaries/custom` |
| 互动记录 | `GET /api/interactions/me`、`POST /api/interactions/like`、`POST /api/interactions/favorite`、`POST /api/interactions/history`、`DELETE /api/interactions/history` |
| 食谱投稿 | `GET/POST /api/recipes/mine`、`GET/PUT/DELETE /api/recipes/mine/:id`、`POST /api/recipes/:id/resubmit` |
| 图片上传 | `POST /api/upload/image`（`multipart/form-data`，字段 `file`） |
| 后台认证 | `POST /api/admin/auth/login`、`GET /api/admin/auth/me`、`POST /api/admin/auth/logout` |
| 后台业务 | `/api/admin/dashboard`、`/api/admin/dishes`、`/api/admin/recipes`、`/api/admin/dictionaries`、`/api/admin/users`、`/api/admin/app-users`、`/api/admin/settings` |

> 详细参数、权限与字段说明见 [`backend/README.md`](Food_Dictionary/Food_Dictionary/backend/README.md)。

## 📸 界面预览

### 前台

| 全部餐食（多维度筛选） | 智能推荐（三菜一汤 / 外卖） |
| --- | --- |
| ![全部餐食](docs/screenshots/front-all-dishes.png) | ![智能推荐](docs/screenshots/front-recommend.png) |

| 上传食谱（自定义属性 + 动态表单） | 个人中心（资料 / 互动 / 我的食谱） |
| --- | --- |
| ![上传食谱](docs/screenshots/front-upload.png) | ![个人中心](docs/screenshots/front-profile.png) |

### 后台管理端

| 数据概览 | 菜品管理 |
| --- | --- |
| ![数据概览](docs/screenshots/admin-dashboard.png) | ![菜品管理](docs/screenshots/admin-dishes.png) |

| 食谱审核 | 字典管理 |
| --- | --- |
| ![食谱审核](docs/screenshots/admin-recipe-audit.png) | ![字典管理](docs/screenshots/admin-dictionary.png) |

| 系统设置 |
| --- |
| ![系统设置](docs/screenshots/admin-settings.png) |

## 📚 项目文档

- 前台说明：[`food_dictionary/README.md`](Food_Dictionary/Food_Dictionary/food_dictionary/README.md)
- 后台说明：[`manner-system/README.md`](Food_Dictionary/Food_Dictionary/manner-system/README.md)
- 后端接口与部署：[`backend/README.md`](Food_Dictionary/Food_Dictionary/backend/README.md)
- 数据库设计：[`backend/docs/database-design.md`](Food_Dictionary/Food_Dictionary/backend/docs/database-design.md)
- 菜品属性与字典设计：[`food_dictionary/docs/dish-attributes.md`](Food_Dictionary/Food_Dictionary/food_dictionary/docs/dish-attributes.md)
- 数据库初始化脚本：[`backend/sql/init.sql`](Food_Dictionary/Food_Dictionary/backend/sql/init.sql)

## 💡 设计亮点与实现说明

1. **审核驱动的内容流**：普通用户只能提交 `recipe_submission`，不能直接写 `dish`；只有审核通过的事务里才生成菜品与关联数据，保证菜品库质量。
2. **动态字典而不是硬编码**：分类、口味、菜品类型、主要食材、适用场景都在数据库与后台维护；前台新增先 `pending`，审核通过才进入筛选与推荐。
3. **推荐规则数据化**：菜品类型带「推荐角色」字段，主要食材带「海鲜标记」，因此新增自定义类型/食材也能参与「三菜一汤 / 外卖」和「不要海鲜」逻辑，而不是靠写死名称判断。
4. **图片链路统一**：头像、菜品图、食谱图都走同一个上传接口与图片压缩工具；数据库只保存 URL/相对路径，图片文件放在 `uploads/`。
5. **本地 SVG 图标**：前后台共用一套本地 SVG 图标映射，跨系统显示一致；不依赖在线 CDN 或系统 emoji 字体。
6. **前后台风格区分**：前台温暖奶油色、后台暗色终端风；后台通过 Vite 代理同源访问后端，也可独立部署并配置 CORS。

## 📌 已知限制与后续可扩展方向

- 密码找回采用**密保问题**，未接入邮箱/短信验证码。
- 图片存储在本地 `uploads/` 目录，生产环境可替换为对象存储（阿里云 OSS / 腾讯云 COS / AWS S3）并返回 CDN 地址。
- 智能推荐是基于规则的随机抽菜（预算、耗时、忌口、口味偏好和推荐角色），不是机器学习模型。
- 目前没有做自动化单元测试；主要是接口级冒烟测试与浏览器端到端联调验证。
- 后续可扩展：每日推荐卡片、评论/评分、操作日志、多语言、后台导入导出等。

---

<p align="center"><sub>课程期末项目 · 一日食光 Food Dictionary · Vue 3 + Express + MySQL</sub></p>
