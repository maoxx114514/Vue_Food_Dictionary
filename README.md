# 一日食光 · Food Dictionary

> 一个集菜品检索、随机配餐、烹饪教学、食谱投稿、动态字典与后台审核于一体的全栈菜品网站。

 <p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-42b883?logo=vue.js&logoColor=white" alt="Vue 3" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Pinia-4-ffd859?logo=pinia&logoColor=black" alt="Pinia" />
  <img src="https://img.shields.io/badge/Element%20Plus-2.14-409EFF" alt="Element Plus" />
  <img src="https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MySQL-5.7-4479A1?logo=mysql&logoColor=white" alt="MySQL" />
</p>

> 说明：本文件位于 `Food_Dictionary/` 目录内；仓库最外层（`E:\vue期末作业\README.md`）还有一份带完整界面截图的总览 README。正式项目与数据库脚本均在 `Food_Dictionary/` 子目录内。

## 项目简介

**一日食光（Food Dictionary）** 是一个前后端分离的全栈 Web 项目：

- **前台**（`Food_Dictionary/food_dictionary`）：注册登录、浏览菜品、智能抽菜、烹饪教学、点赞收藏、上传食谱、个人中心。
- **后台**（`Food_Dictionary/manner-system`）：菜品管理、食谱审核、动态字典维护、管理员管理、前台用户管理、数据概览与系统设置。
- **后端**（`Food_Dictionary/backend`）：Express REST API + MySQL，负责账号认证、业务数据、图片上传与权限校验。

核心业务链路：

> 用户注册登录 → 浏览/筛选菜品 → 查看烹饪教学 → 点赞收藏 → 上传食谱（图片 + 食材 + 步骤 + 小贴士，可自定义分类/口味/菜品类型/食材/场景）→ 后台审核 → 通过后自动写入菜品库并上架 → 前台立即可见。

## 功能特性

### 前台

- **账号体系**：账号/昵称分别注册；JWT 登录与退出；密保问题找回密码；个人中心可改昵称、换头像（12 个本地 SVG 头像或上传本地图片）、修改用户名/密码（需验证原密码）。
- **首页**：3 屏轮播图（菜品图 / 上传食谱入口 / 首页标语）、按分类切换菜品；站点名称与首页标语来自后台系统设置。
- **智能推荐**：三菜一汤 / 外卖两种随机模式；人数、整单预算、最长耗时、口味偏好（加权）、忌口（不要辣、不要海鲜、不吃某食材/某道菜）；支持「换一批」。
- **全部餐食**：口味、食材、场景、难度筛选，关键词搜索、排序、清空筛选；点击卡片打开烹饪教学。
- **烹饪教学**：弹窗展示所需食材、烹饪步骤、小贴士；打开即记录浏览历史。
- **点赞 / 收藏 / 浏览记录**：持久化到数据库，个人中心查看（浏览历史保留最近 10 条）。
- **上传食谱**：基本信息、所需食材、烹饪步骤、小贴士、图片上传；五个字典维度支持「＋ 自定义」（先 `pending` 待审核）；「我的食谱」查看状态/驳回原因、编辑重提、删除。
- **图标与响应式**：前后台共用本地 SVG 图标（33 个，不依赖系统 emoji 字体）；移动端响应式适配。

### 后台

- **登录与角色**：JWT 登录；角色 `super_admin` / `editor` / `guest` 权限不同。
- **数据概览**：菜品总数、已上架数、分类数、后台账号数、分类分布、最新菜品、待审核数量等。
- **菜品管理**：搜索、按分类筛选、分页、新增/编辑（含食材/步骤/小贴士/图片）、删除、上下架。
- **食谱审核**：列表搜索、状态筛选、查看完整详情、通过（事务内写入菜品库并上架）或驳回（必填原因）、删除审核记录。
- **字典管理**：五个维度统一管理，支持搜索、状态筛选、新增、编辑、通过、驳回、启用、停用、删除（任意状态可尝试删除；存在关联菜品时拦截并列出菜品）。
- **管理员管理**：新增、编辑显示名/角色/状态、重置密码、删除；不能删除/禁用自己，不能删除最后一个超级管理员。
- **前台用户管理**：搜索、启用/禁用、查看用户资料与食谱、删除用户（保留已通过生成的菜品）。
- **系统设置**：4 项真实生效配置 —— 站点名称、首页标语、前台显示热量、图片大小上限（1~20MB）。
- **界面**：暗色「终端/控制台」风格，与前台暖色奶油风形成区分。

### 后端与数据库

- **Express REST API**：JWT（前台用户 / 后台管理员两套）、bcrypt 密码哈希、multer 图片上传、统一响应与错误处理。
- **动态字典**：`dictionary_item` 统一维护五个维度；用户新增进入 `pending`，审核通过为 `approved` 后才进入前台筛选、推荐和可选项。
- **食谱审核事务**：通过时创建菜品及分类/食材/场景/标签关联、所需食材、步骤、小贴士，并更新投稿状态与审核人；审核前再次校验所引用字典项均为 `approved`。
- **图片上传**：浏览器端 Canvas 压缩（webp/jpeg，最长边 1200px），再上传到后端 `backend/uploads/YYYYMM/`，数据库只保存 `/uploads/...` 路径。
- **数据库**：MySQL 5.7 兼容（未使用 8.0 专属语法），`utf8mb4`，17 张表。

## 初始数据（以 food_dictionary_init.sql 为准）

初始化脚本：[`Food_Dictionary/backend/sql/food_dictionary_init.sql`](Food_Dictionary/backend/sql/food_dictionary_init.sql)
（开头自带 `CREATE DATABASE IF NOT EXISTS` 与 `USE food_dictionary`，可直接对整个连接运行；另保留 Navicat 原始导出 `Food_Dictionary/backend/sql/food_dictionary.sql`，不含建库语句）。

> ⚠️ 两个脚本都会 `DROP TABLE IF EXISTS` 后重建并覆盖已有数据，只用于空库/开发库，执行前请备份。

脚本初始包含：

| 数据 | 初始内容 |
| --- | --- |
| 后台管理员 `admin_user`（1 个） | `admin`（超级管理员，密码 `123456`） |
| 前台用户 `app_user`（2 个） | `admin`、`cooper`（密码均 `123456`） |
| 字典项 `dictionary_item`（40 项） | 分类 6（减脂/清淡/快手早餐/香辣/汤品/甜品）；口味 8（通过 6：清淡/咸鲜/酸甜/香辣/甜香/麻辣；驳回 1：酸辣；停用 1：蒜香）；菜品类型 7（主食/荤菜/素菜/汤品/甜品/卤味/快餐，均带推荐角色）；主要食材 11（鸡肉/畜肉/水产/蛋类/奶制品/豆类/蔬菜/菌菇/主食/薯类/海鲜）；适用场景 8（早餐/午餐/晚餐/夜宵/下午茶/下饭/减脂/宴客） |
| 标签 `tag`（21 个） | 菜品与食谱使用的自由标签（含测试标签） |
| 菜品 `dish`（18 道） | 原 16 道演示菜 + 番茄肥牛卷 + 可可燕麦曲奇（无黄油版）；全部上架，含分类/食材/场景/标签/所需食材/步骤/小贴士 |
| 食谱投稿 `recipe_submission` | 0 条 |
| 系统设置 `sys_setting`（4 项） | `siteName`=一日食光、`slogan`=今天吃什么？、`showKcal`=true、`uploadLimit`=10 |
| 用户互动 | `user_like` 1 条、`user_favorite` 1 条、`user_browse_history` 6 条（均为前台用户 `cooper` 的演示数据） |

其余关联表行数：`dish_category` 27、`dish_ingredient` 40、`dish_scene` 46、`dish_tag` 36、`dish_material` 89、`dish_step` 85、`dish_tip` 35。

## 系统架构

```mermaid
flowchart LR
    U[浏览器 / 移动端] -->|http://IP:5173| F["前台 food_dictionary<br/>Vue 3 + Pinia + Element Plus"]
    U -->|http://IP:5174| A["后台 manner-system<br/>Vue 3 + Element Plus 暗色终端风"]
    F -->|"/api、/uploads（Vite 代理）"| B["Express API :3000"]
    A -->|"/api、/uploads（Vite 代理）"| B
    B -->|mysql2 :3306| D[("MySQL 5.7<br/>food_dictionary")]
    B --> S["uploads/ 本地图片目录"]
```

> 两个前端在开发环境中都通过 Vite 代理访问 `/api` 和 `/uploads`，因此同源、不涉及 CORS；部署时也可把前端 `dist/` 和 `/api`、`/uploads` 放到 Nginx 同一域名下。

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 前台框架 | Vue 3（`<script setup>`）、Vue Router 4、Pinia、Vite 6 |
| 前台 UI / 请求 | Element Plus、Axios、原生 CSS（主题变量定制） |
| 后台管理 | Vue 3、Vue Router 4、Element Plus、Axios、Vite 6 |
| 后端 | Node.js（≥ 18）、Express 4、mysql2、jsonwebtoken、bcryptjs、multer、cors、dotenv |
| 数据库 | MySQL 5.7（phpStudy 环境，默认端口 3306，可配置） |
| 图片处理 | 浏览器端 Canvas 压缩（WebP / JPEG）+ 服务端 Multer 上传 |

## 项目结构

```text
Food_Dictionary/
├── README.md                     # 本文件
├── food_dictionary_init.sql      # 一键初始化 SQL 副本（与 backend/sql/food_dictionary_init.sql 相同）
├── food_dictionary/              # 前台：Vue 3 + Pinia + Element Plus + Vite（默认 5173）
│   ├── public/icons/emoji/       # 33 个本地 SVG 图标
│   ├── docs/dish-attributes.md   # 菜品属性说明
│   └── src/
│       ├── api/                  # auth/dictionary/dish/interaction/recipe/upload/settings
│       ├── components/           # 页面与组件（首页/推荐/全部餐食/上传食谱/教学/个人中心/登录注册/找回密码…）
│       ├── stores/               # user/dish/dictionary/filter/interaction/recipe/settings
│       ├── utils/                # request、url、图片压缩、emoji 图标映射、数据规范化
│       ├── data/                 # 字典种子、安全问答、筛选选项
│       ├── router.js             # 路由 + 登录守卫
│       └── style.css             # 全局主题与 Element Plus 变量定制
├── manner-system/                # 后台管理端：Vue 3 + Element Plus + Vite（默认 5174，暗色终端风）
│   ├── public/icons/emoji/       # 与前台相同的 33 个本地 SVG 图标
│   └── src/
│       ├── api/                  # 后台接口统一封装
│       ├── components/           # Login/Home/MyAside/MyHeader/ImageUploader/EmojiIcon
│       │   └── subcomponents/    # 数据概览、菜品、食谱审核、字典、管理员、前台用户、设置
│       ├── mock/data.js          # 仅保留字典维度与推荐角色常量（不再是静态 mock 数据）
│       ├── utils/                # request、url、图片处理、数据规范化
│       ├── router.js             # 路由 + token 守卫
│       └── style.css             # 暗色终端风格主题
└── backend/                      # Express 后端 + SQL + 文档（默认 3000）
    ├── src/
    │   ├── config/               # env、数据库连接池
    │   ├── middleware/           # auth（JWT 鉴权）、error、upload（Multer）
    │   ├── routes/               # 公开/用户接口 + /api/admin/* 管理接口
    │   ├── services/             # user/dish/dictionary/interaction/recipe 业务逻辑
    │   └── utils/                # 校验、响应、映射、字典工具
    ├── sql/
    │   ├── food_dictionary_init.sql  # 一键建库 + 17 张表 + 初始数据
    │   └── food_dictionary.sql       # Navicat 原始导出（不含建库语句）
    ├── docs/database-design.md
    ├── uploads/                   # 上传图片目录（运行时生成，不入库）
    ├── .env.example
    └── README.md
```

## 快速开始

### 环境要求

- Node.js **≥ 18**（带 npm）
- MySQL **5.7+**（默认端口 **3306**，可在 `.env` 的 `DB_PORT` 中修改）
- 可选：Navicat / DataGrip 等数据库管理工具

### 1. 初始化数据库

先确保 MySQL 已启动。使用 Navicat 或命令行执行 [`Food_Dictionary/backend/sql/food_dictionary_init.sql`](Food_Dictionary/backend/sql/food_dictionary_init.sql)（创建 `food_dictionary` 库、17 张表并插入初始数据）：

```bash
mysql -h 127.0.0.1 -P 3306 -u root -p < Food_Dictionary/backend/sql/food_dictionary_init.sql
```

> 脚本会 `DROP TABLE` 重建并覆盖现有数据，请先备份自己的数据；若使用不含建库语句的 `food_dictionary.sql`，需先手动创建并选中 `food_dictionary` 库再执行。

### 2. 启动后端

```bash
cd Food_Dictionary/backend
Copy-Item .env.example .env      # PowerShell；Linux/macOS 用 cp
# 编辑 .env，至少确认 DB_PORT、DB_USER、DB_PASSWORD 与本机 MySQL 一致
npm install
npm start                        # 默认端口 3000
```

启动后可访问 <http://localhost:3000/api/health> 确认数据库连接正常。

### 3. 启动前台

```bash
cd Food_Dictionary/food_dictionary
npm install
npm run dev                      # http://localhost:5173
```

### 4. 启动后台

```bash
cd Food_Dictionary/manner-system
npm install
npm run dev                      # http://localhost:5174
```

### 5. 访问与登录

| 入口 | 地址 | 初始账号 |
| --- | --- | --- |
| 前台用户端 | <http://localhost:5173> | `admin / 123456`、`cooper / 123456`，也可自行注册新账号 |
| 后台管理端 | <http://localhost:5174> | `admin / 123456`（其他角色可在「管理员管理」中新增） |
| 后端 API | <http://localhost:3000> | 健康检查：`GET /api/health` |

> **局域网/手机访问**：前端 `vite.config.js` 已配置 `host: '0.0.0.0'` 并代理 `/api`、`/uploads` 到 `localhost:3000`；其他设备使用 Vite 启动日志中的 `Network: http://<局域网IP>:5173/`（后台 5174）访问即可，后端 `.env` 保持 `HOST=0.0.0.0`。

### 6. 生产构建

```bash
# 两个前端分别打包
npm run build   # Food_Dictionary/food_dictionary → dist/
npm run build   # Food_Dictionary/manner-system → dist/
# 后端无需打包，可用 pm2 等进程管理器运行 `node src/index.js`
```

部署到 Nginx 时，把前台 `dist/` 作为静态站点，并将 `/api`、`/uploads` 反向代理到 `http://127.0.0.1:3000`（后台同样处理）。若前后端完全分离部署，可在前端 `.env` 设置 `VITE_API_BASE_URL=http://后端地址:3000`，并在后端 `CORS_ORIGIN` 中配置允许的来源。

## 主要环境变量（`Food_Dictionary/backend/.env`）

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 后端监听端口 |
| `HOST` | `0.0.0.0` | 监听地址（允许局域网访问） |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | MySQL 地址与端口 |
| `DB_USER` / `DB_PASSWORD` | `root` / `your_mysql_password` | MySQL 账号密码（`your_mysql_password` 为示例占位符） |
| `DB_NAME` | `food_dictionary` | 数据库名 |
| `JWT_SECRET` | 示例值（需修改） | 令牌签名密钥 |
| `JWT_USER_EXPIRES` / `JWT_ADMIN_EXPIRES` | `7d` / `12h` | 前台 / 后台令牌有效期 |
| `CORS_ORIGIN` | 模板默认 `http://localhost:5173,http://localhost:5174` | 允许跨域的前端地址（逗号分隔，留空=允许全部） |
| `UPLOAD_MAX_MB` | `10` | 上传大小兜底上限（后台「系统设置」的 `uploadLimit` 优先） |

## 项目文档

- 总览（含界面截图）：[`../README.md`](../README.md)
- 前台说明：[`food_dictionary/README.md`](food_dictionary/README.md)
- 后台说明：[`manner-system/README.md`](manner-system/README.md)
- 后端接口与部署：[`backend/README.md`](backend/README.md)
- 数据库设计：[`backend/docs/database-design.md`](backend/docs/database-design.md)
- 菜品属性与字典设计：[`food_dictionary/docs/dish-attributes.md`](food_dictionary/docs/dish-attributes.md)
- 数据库初始化脚本（一键建库）：[`backend/sql/food_dictionary_init.sql`](backend/sql/food_dictionary_init.sql)

## 已知限制与后续可扩展方向

- 密码找回采用**密保问题**，未接入邮箱/短信验证码。
- 图片存储在本地 `uploads/` 目录，生产环境可替换为对象存储并返回 CDN 地址。
- 智能推荐是基于规则的随机抽菜（预算、耗时、忌口、口味偏好和推荐角色），不是机器学习模型。
- 目前没有自动化单元测试，主要依赖接口级冒烟测试与浏览器端端到端联调验证。
- 后续可扩展：评论/评分、操作日志、多语言、后台导入导出等。

---

<p align="center"><sub>课程期末项目 · 一日食光 Food Dictionary · Vue 3 + Express + MySQL</sub></p>
