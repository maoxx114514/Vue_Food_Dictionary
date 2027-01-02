# 一日食光 · food

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3-42b883?logo=vue.js&logoColor=white" alt="Vue 3" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Pinia-4-ffd859?logo=pinia&logoColor=black" alt="Pinia" />
  <img src="https://img.shields.io/badge/Element%20Plus-2-409EFF" alt="Element Plus" />
  <img src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MySQL-5.7-4479A1?logo=mysql&logoColor=white" alt="MySQL" />
</p>

一个基于 **Vue 3 + Express + MySQL** 的前后端分离菜品网站课程项目：

- 前台展示数据库中的菜品，支持浏览、按条件筛选、随机抽菜、查看烹饪教学、上传食谱和个人中心；
- 后台对菜品、口味/场景标签、注册用户和用户上传的食谱进行管理；
- 后端使用 Express + EJS：后端首页和错误页由 EJS 渲染，`/api` 接口继续向前台和后台返回 JSON；所有数据统一保存在 MySQL 中，图片通过 multer 上传并由 `/uploads` 静态访问。
- 前台、后台与后端 EJS 页面统一采用蔚蓝档案风格：蓝白天空、点阵斜纹与圆环背景，带纸纹、胶带和硬边阴影的纸张卡片，蓝青渐变按钮与矢量食物装饰。

## 项目结构

仓库根目录为 `Vue_Food_Dictionary`，项目代码位于 `food/` 目录：

```text
Vue_Food_Dictionary/
├── README.md
└── food/
    ├── nodejs/                   # Express + EJS 后端（端口 3000）
    │   ├── views/                # EJS 页面模板
    │   ├── docs/database-design.md
    │   ├── public/icons/         # 本地 SVG 菜品/头像图标
    │   ├── sql/food_dictionary_init.sql
    │   ├── src/
    │   └── uploads/              # 上传图片按年月保存
    ├── vuejs/                    # 前台 Vue 3（端口 5173）
    │   ├── docs/dish-attributes.md
    │   └── src/
    └── admin/                    # 后台 Vue 3（端口 5174）
        └── src/
```

## 系统架构

```mermaid
graph LR
    U[浏览器] --> F[前台 vuejs<br/>Vue 3 · 5173]
    U --> A[后台 admin<br/>Vue 3 · 5174]
    F -->|Vite 代理 /api /icons /uploads| B[后端 nodejs<br/>Express · 3000]
    A -->|Vite 代理 /api /icons /uploads| B
    B -->|mysql2| D[(MySQL<br/>food_dictionary · 3306)]
    B -->|/uploads 静态资源| I[nodejs/uploads/年月]
```

## 功能

### 前台（vuejs）

- 登录、注册（账号 + 昵称 + 密保问题）、密保找回密码；
- 首页：轮播图、最新菜品、按口味查看；
- 全部餐食：按口味、场景筛选，关键词搜索，点击卡片查看烹饪教学；
- 智能推荐：选择模式（三菜一汤 / 外卖）、是否不要辣、口味偏好后，先按条件筛选候选菜品，再从候选中直接随机抽取；不做复杂算法或加权；
- 菜品点赞、收藏、浏览记录（浏览记录最多保留 10 条）；
- 上传 / 编辑我的食谱：口味、场景、热量、耗时、所需食材、烹饪步骤、小贴士、菜品图片（选填）；提交后可在个人中心查看审核状态；
- 个人中心：头像（本地 SVG 预设）、昵称、用户名、密码、点赞、收藏、浏览记录、我的食谱；浏览记录时间以浅蓝胶带贴在卡片顶部，食谱审核状态以黄、绿、红三色胶带贴在卡片顶部，编辑和删除入口在卡片底部操作区。

### 后台（admin）

- 数据概览：菜品、已上架、口味、场景和用户数量，口味分布柱状图和场景分布扇形图；
- 菜品管理：列表搜索、分页、新增、编辑、上下架、删除、上传菜品图片；图片和名称分两列显示；支持导出表格（编号、名称、口味、场景、热量、耗时）；
- 食谱审核：按状态、关键词搜索和分页，查看详情，通过（生成并上架菜品）、驳回、删除；
- 标签管理：维护口味和场景（新增、编辑、删除），有关联菜品时阻止删除；
- 用户管理：搜索、状态筛选、启用/停用和删除注册用户。

### 图片上传

- 前台和后台都支持选择本地图片上传：`jpg / jpeg / png / webp`，单张不超过 `5MB`；
- 使用 `multer` 将原图保存到 `nodejs/uploads/年月/`，不做 Canvas 压缩、WebP 转换或 Base64 保存；
- 上传接口返回 `/uploads/...` 相对地址，分别保存到 `dish.image_url`、`recipe_submission.image_url`；
- `icon` 字段是图片为空时的兜底图标，对应 `nodejs/public/icons/` 下的本地 SVG 文件。

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 前台 | Vue 3、Vue Router、Pinia、Element Plus、Axios、Vite |
| 后台 | Vue 3、Vue Router、Pinia、Element Plus、Axios、Vite |
| 后端 | Node.js、Express、EJS、mysql2、jsonwebtoken、bcryptjs、multer、cors、dotenv |
| 数据库 | MySQL 5.7，库名 `food_dictionary` |

## 快速开始

环境要求：**Node.js ≥ 18**、**MySQL 5.7+**。

### 1. 导入数据库

在仓库根目录执行：

```bash
mysql -u root -p < food/nodejs/sql/food_dictionary_init.sql
```

脚本会创建 `food_dictionary` 数据库、**12 张表**和初始数据。注意脚本开头会先删除同名旧库，已有数据会被清空，执行前请备份。

### 2. 启动后端

```bash
cd food/nodejs
npm install
cp .env.example .env
# 按本机 MySQL 修改 .env 中的 DB_PORT、DB_USER、DB_PASSWORD、JWT_SECRET 等
npm run dev
# http://localhost:3000
```

### 3. 启动前台

```bash
cd food/vuejs
npm install
npm run dev
# http://localhost:5173
```

### 4. 启动后台

```bash
cd food/admin
npm install
npm run dev
# http://localhost:5174
```

两个前端的 Vite 开发服务器会把 `/api`、`/icons`、`/uploads` 代理到 `http://localhost:3000`，因此需先启动后端和 MySQL。

## 初始数据

初始数据统一以 `food/nodejs/sql/food_dictionary_init.sql` 为准：

| 项目 | 数量 |
| --- | --- |
| 数据表 | 12 张 |
| 后台管理员 | 1 个 |
| 前台用户 | 2 个（admin、cooper） |
| 字典项 | 14 条（口味 6 条、场景 8 条） |
| 菜品 | 18 道（全部上架） |
| 菜品-场景关联 | 46 条 |
| 所需食材 | 89 条 |
| 烹饪步骤 | 85 条 |
| 小贴士 | 35 条 |
| 食谱投稿 | 0 条 |
| 点赞 / 收藏 | 1 条 / 1 条 |
| 浏览记录 | 10 条 |

### 初始账号

| 端 | 账号 | 密码 |
| --- | --- | --- |
| 后台管理 | admin | 123456 |
| 前台 | admin | 123456 |
| 前台 | cooper | 123456 |

## 主要接口

所有接口返回统一 JSON 格式。前台使用用户 JWT，后台使用管理员 JWT。

| 模块 | 接口前缀 | 说明 |
| --- | --- | --- |
| 前台认证 | `/api/auth` | 注册、登录、当前用户、资料、用户名、密码、密保、找回密码 |
| 前台字典 | `/api/dictionaries` | 获取口味和场景 |
| 前台菜品 | `/api/dishes` | 菜品列表（筛选/搜索/分页）、菜品详情 |
| 前台食谱 | `/api/recipes` | 我的食谱列表、提交、详情、编辑、删除 |
| 前台互动 | `/api/interactions` | 点赞、收藏、浏览记录 |
| 图片上传 | `/api/upload/image`、`/api/admin/upload/image` | 前台 / 后台图片上传 |
| 后台认证 | `/api/admin/auth` | 管理员登录、当前管理员、退出 |
| 后台概览 | `/api/admin/dashboard` | 数据概览 |
| 后台菜品 | `/api/admin/dishes` | 菜品增删改查、上下架 |
| 后台字典 | `/api/admin/dictionaries` | 口味/场景增删改查、查询关联菜品 |
| 后台食谱审核 | `/api/admin/recipes` | 列表、详情、通过、驳回、删除 |
| 后台管理员 | `/api/admin/users` | 管理员增删改查、重置密码 |
| 后台前台用户 | `/api/admin/app-users` | 前台用户列表、详情、启停、删除 |

## 项目文档

- [前台说明（vuejs）](food/vuejs/README.md)
- [后台说明（admin）](food/admin/README.md)
- [后端说明（nodejs）](food/nodejs/README.md)
- [数据库设计文档](food/nodejs/docs/database-design.md)
- [菜品字段说明](food/vuejs/docs/dish-attributes.md)

## 说明

- 本项目以基础 CRUD 和数据库展示为核心，不包含角色权限系统、字典审核流程、自定义字典项、推荐算法或图片压缩逻辑。
- 前台以菜品图片 `image_url` 优先展示，为空时回退到 `icon` 本地 SVG 图标；头像使用 `nodejs/public/icons` 中的预设 SVG 图标。
- 浏览器端和后台端均包含响应式布局，适配桌面端和移动端。
