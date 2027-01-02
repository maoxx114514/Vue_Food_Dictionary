# 一日食光后端（nodejs）

Node.js + Express + EJS + MySQL 后端：后端自己的首页、错误页使用 EJS 模板渲染，并采用与 Vue 前后台一致的蔚蓝档案风蓝白纸张界面；`/api` 下的接口继续返回 JSON，为前台 `vuejs` 和后台 `admin` 提供数据。

## 启动

```bash
npm install
npm run dev     # 默认 http://localhost:3000
```

`.env`（参考 `.env.example`）：

```
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的密码
DB_NAME=food_dictionary
JWT_SECRET=自定义密钥
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
```

初始化数据库：导入 [`sql/food_dictionary_init.sql`](sql/food_dictionary_init.sql)。脚本开头会 `DROP DATABASE IF EXISTS food_dictionary` 后重新 `CREATE DATABASE`，重建 12 张表并写入初始数据（执行前请备份已有数据）；旧的 Navicat 备份已删除。

## 目录结构

```
nodejs/
├── .env.example
├── package.json
├── public/icons/         # 本地 SVG 图标（33 个）
├── uploads/202612/       # 菜品图片（初始 18 张 webp），通过 /uploads 访问
├── sql/
│   └── food_dictionary_init.sql
├── docs/
│   └── database-design.md
├── views/
│   ├── home.ejs          # 蔚蓝档案风后端首页（EJS 模板）
│   └── error.ejs         # 错误/404 页面（EJS 模板）
└── src/
    ├── index.js          # 启动入口：检查数据库后 listen(3000)
    ├── app.js            # Express 总装：EJS、CORS、静态资源、页面路由和接口路由
    ├── config/           # env.js、db.js（连接池 + 事务）
    ├── middleware/       # auth.js、error.js、upload.js（multer 图片上传）
    ├── utils/            # response.js、query.js、validate.js、mapper.js、dict.js
    ├── routes/
    │   ├── page.js       # EJS 页面路由
    │   ├── user/         # 负责 vuejs 前台接口，挂在 /api
    │   │   ├── index.js  # 健康检查和前台接口汇总
    │   │   └── auth.js / dict.js / dish.js / recipe.js / action.js / upload.js
    │   └── admin/        # 负责 admin 后台接口，挂在 /api/admin
    │       ├── index.js  # 后台接口汇总
    │       └── auth.js / dashboard.js / dish.js / dict.js / recipe.js / admin.js / user.js / upload.js
    └── services/         # user.js / dish.js / dict.js / recipe.js / action.js（业务与 SQL）
```

## 页面与接口分工

- 浏览器访问 `GET /`：由 EJS 模板 `views/home.ejs` 渲染后端首页；
- 访问不存在的页面：由 EJS 模板 `views/error.ejs` 渲染 404/错误页；
- `src/routes/user` 挂载在 `/api`：负责 `vuejs` 的 JSON 接口和 `/api/health`；
- `src/routes/admin` 挂载在 `/api/admin`：负责 `admin` 的 JSON 接口；
- `/api` 下不存在的地址也返回 JSON 404，不会返回 HTML 页面。

## 鉴权

- 前台登录返回 `typ: 'user'` 的 JWT；后台登录返回 `typ: 'admin'` 的 JWT，前端请求带 `Authorization: Bearer <token>`。
- 后台不再有角色区分：`requireAdmin` 校验管理员 token 即放行全部后台接口；`requireAdmin` 之外没有 `requireAdminWriter` / `requireSuperAdmin`。
- 账号安全保护：管理员不能删除或停用当前登录的管理员账号。
- 密码使用 bcryptjs 加密。

## 数据模型（12 张表）

`admin_user`、`app_user`、`dictionary_item`（仅 flavors / scenes）、`dish`、`dish_scene`、`dish_material`、`dish_step`、`dish_tip`、`recipe_submission`、`user_like`、`user_favorite`、`user_browse_history`。详见 [docs/database-design.md](docs/database-design.md)。

菜品只保留：名称、图标 `icon`（兜底 SVG）、图片地址 `image_url`（可空，如 `/uploads/202701/xxx.png`）、口味、场景列表、热量、耗时、所需食材、烹饪步骤、小贴士、上架状态；不再有分类/菜品类型/难度/辣度/价格/标签/主要食材/系统设置。图片上传使用 `multer`：只接受 jpg / jpeg / png / webp，单张不超过 5MB，原图保存到 `uploads/年月/`，不做压缩；前台食谱和后台菜品都可上传，文件通过 `/uploads/...` 静态访问。

## 接口一览

### 前台

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/register` | 注册（账号、昵称、密码、密保） |
| POST | `/api/auth/login` | 登录 |
| GET | `/api/auth/me` | 当前用户 |
| PUT | `/api/auth/profile` | 修改昵称/头像 |
| PUT | `/api/auth/username` | 修改用户名 |
| PUT | `/api/auth/password` | 修改密码 |
| GET | `/api/auth/password-question` | 查询密保问题 |
| POST | `/api/auth/reset-password` | 密保重置密码 |
| GET | `/api/dictionaries` | 口味、场景列表 |
| GET | `/api/dishes` | 已上架菜品列表（`flavor`、`scenes`、`keyword` 筛选） |
| GET | `/api/dishes/:id` | 菜品详情 |
| GET/POST/PUT/DELETE | `/api/recipes...` | 我的食谱：列表、详情、提交、修改、删除 |
| POST | `/api/upload/image` | 前台登录用户上传图片（multipart 字段 `file`，≤5MB）；返回 `url` |
| GET/POST/DELETE | `/api/interactions...` | 点赞、收藏、浏览记录 |

### 后台

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/admin/auth/login` | 管理员登录 |
| GET | `/api/admin/auth/me` | 当前管理员 |
| POST | `/api/admin/auth/logout` | 退出 |
| GET | `/api/admin/dashboard` | 统计概览 |
| GET/POST/PUT/DELETE | `/api/admin/dishes...` | 菜品 CRUD；`PATCH /:id/status` 上下架 |
| GET/POST/PUT/DELETE | `/api/admin/dictionaries...` | 字典 CRUD；`GET /:id/dishes` 查询关联菜品 |
| GET/PUT/POST/DELETE | `/api/admin/recipes...` | 投稿列表/详情、通过、驳回、删除 |
| GET/POST/PUT/DELETE | `/api/admin/users...` | 管理员管理；`POST /:id/reset-password` |
| GET/PUT/DELETE | `/api/admin/app-users...` | 前台用户列表、详情、启停、删除 |
| POST | `/api/admin/upload/image` | 管理员上传菜品图片（multipart 字段 `file`，≤5MB）；返回 `url` |

所有响应为 JSON：成功 `{ code: 0, message, data }`，失败 `{ code, message }`。

## 初始账号

| 端 | 账号 | 密码 |
| --- | --- | --- |
| 后台 | admin | 123456 |
| 前台 | admin | 123456 |
| 前台 | cooper | 123456 |

没有 editor / guest 或 foodie01 账号（那是旧备份里的演示数据，现已不适用）。

## 初始数据（food_dictionary_init.sql）

管理员 1、前台用户 2、字典 14（口味 6：清淡/咸鲜/酸甜/香辣/甜香/麻辣；场景 8：早餐/午餐/晚餐/夜宵/下午茶/下饭/减脂/宴客）、菜品 18（全部上架）、菜品-场景 46、所需食材 89、步骤 85、小贴士 35、投稿 0、点赞 1、收藏 1、浏览记录 10。系统设置表、标签表、分类/类型/食材关联表已移除。
