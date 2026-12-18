# 一日食光 · 后端（Express + MySQL）

后端接口服务，运行在 **http://localhost:3000**，数据库为 phpStudy 的 MySQL 5.7.26（端口 **3308**，数据库 `food_dictionary`）。前台（`food_dictionary`，5173）和后台（`manner-system`，5174）都已接入本接口，完整流程「注册/登录 → 上传食谱（图片上传 + 字典自定义）→ 后台审核 → 通过后写入菜品库 → 前台展示」已跑通。

## 文档与脚本

- 数据库设计：[docs/database-design.md](docs/database-design.md)
- 初始化 SQL（建库建表 + 演示数据）：[sql/init.sql](sql/init.sql)
- 旧库补 `app_user` 的 admin 账号：[sql/001_add_app_admin.sql](sql/001_add_app_admin.sql)
- 旧库精简系统设置（10 项 → 4 项）：[sql/002_simplify_settings.sql](sql/002_simplify_settings.sql)
- 字段说明：[../food_dictionary/docs/dish-attributes.md](../food_dictionary/docs/dish-attributes.md)

## 启动

```bash
cd backend
npm install
# 首次：在 Navicat 里对 food_dictionary 运行 sql/init.sql（会重建表，仅开发库）
npm start         # node src/index.js
# 或开发模式（自动重启）：npm run dev
```

连接配置在 `.env`（模板见 `.env.example`）：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 接口端口 |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3308` | MySQL 地址 |
| `DB_USER` / `DB_PASSWORD` | `root` / `123456` | 本机 phpStudy 的账号密码 |
| `DB_NAME` | `food_dictionary` | 数据库名 |
| `JWT_SECRET` | 本地演示密钥 | 上线务必更换 |
| `JWT_USER_EXPIRES` / `JWT_ADMIN_EXPIRES` | `7d` / `12h` | 前台 / 后台 token 有效期 |
| `CORS_ORIGIN` | 5173/5174 的 localhost 与 127.0.0.1 | 允许跨域的前端地址（逗号分隔） |
| `UPLOAD_MAX_MB` | `10` | 单张图片大小上限的兜底值（MB）；后台「系统设置」里的图片大小上限优先 |

## 默认账号（来自 init.sql）

| 角色 | 账号 | 密码 | 说明 |
| --- | --- | --- | --- |
| 后台管理员 | `admin` | `123456` | 超级管理员（`super_admin`） |
| 后台管理员 | `editor` | `123456` | 编辑（`editor`） |
| 后台管理员 | `guest` | `123456` | 访客（`guest`，默认停用） |
| 前台用户 | `admin` | `123456` | 补充的演示用户，密保问题「你最喜欢的菜是什么？」 |

所有种子账号的密码都是 `123456`，对应数据库里存的是 bcrypt 哈希（不是明文）。

## 接口一览（统一前缀 `/api`，返回格式 `{ code, message, data }`）

- 基础：`GET /api/health`（检测数据库连接）
- 站点设置：`GET /api/settings`（公开，返回 `siteName / slogan / showKcal / uploadLimit` 四项）
- 前台认证与资料（`/api/auth`）
  - `POST /register`、`POST /login`、`GET /me`（需 token）
  - `PUT /profile`（昵称、头像；头像只接受 emoji 或已上传图片 URL）
  - `PUT /username`、`PUT /password`（都需要当前密码）
  - `GET /password-question?username=`、`POST /reset-password`（用密保问题重置）
- 字典（`/api/dictionaries`）
  - `GET /`：按维度返回所有 **已通过** 的字典项（`categories / flavors / dishTypes / ingredients / scenes`）
  - `GET /pending`：当前用户自己提交的**待审核**项
  - `POST /custom`：用户自定义新增 → 进入 `pending`（不立即公开）
- 菜品（/api/dishes）
  - `GET /`：只有已上架菜品；支持筛选 `flavor`、`type`、`difficulty`、`categories`、`scenes`、`ingredients`（多个食材=同时包含）、`excludeIngredients`（用于「不要海鲜」忌口）、`excludeTypes`、`keyword`、`sort`（`kcal-asc` / `time-asc`）、`page` / `pageSize`
  - `GET /:id`：菜品详情（含食材、步骤、小贴士等）
- 食谱投稿（/api/recipes，均需前台 token）
  - `POST /`：提交食谱（默认 `pending`，方案 A：引用的字典项必须全部 `approved`）
  - `GET /mine`、`GET /mine/:id`
  - `PUT /:id`：修改后重新提交（重置为 `pending`；`approved` 的不能改）
  - `DELETE /:id`：删除自己的投稿（`approved` 的不能删）
- 用户互动（/api/interactions，浏览记录游客静默忽略）
  - `GET /me`（点赞、收藏、最近浏览）、`POST /likes/:dishId/toggle`、`POST /favorites/:dishId/toggle`
  - `POST /history`（每个用户只保留最近 10 条）、`DELETE /history`
- 图片上传（/api/upload）
  - `POST /image`：前台 token + `multipart/form-data` 的 `file` 字段；只收 jpg / png / webp，默认 ≤10MB；存到 `uploads/YYYYMM/时间戳-随机.扩展名`，返回 `{ url, filename, originalName, size, mime }`
- 后台接口（/api/admin，均需后台 token，Header：`Authorization: Bearer <token>`）
  - 认证：`POST /auth/login`、`GET /auth/me`、`POST /auth/logout`
  - 数据概览：`GET /dashboard`（菜品/分类/用户/待审食谱/待审字典等统计）
  - 菜品管理：`GET /dishes`、`GET /dishes/:id`、`POST /dishes`、`PUT /dishes/:id`、`PATCH /dishes/:id/status`、`DELETE /dishes/:id`（改菜品写操作要求 editor 及以上，guest 只读）
  - 食谱审核：`GET /recipes`、`GET /recipes/:id`、`POST /recipes/:id/approve`、`POST /recipes/:id/reject`（驳回必须填原因；通过时在一个事务里写入菜品，并挂好分类、口味、类型、食材、场景、食材清单、步骤、小贴士，同时记录审核人和审核时间）
  - 字典管理：`GET /dictionaries`、`POST /dictionaries`、`PUT /dictionaries/:id`、`DELETE /dictionaries/:id`（仅已驳回项可删）、`POST /dictionaries/:id/approve|reject|disable|enable`
  - 前台用户：`GET /app-users`、`GET /app-users/:id`（含上传的食谱和统计）、`PATCH /app-users/:id/status`
  - 管理员管理：`GET /users`、`GET /users/:id`、`POST /users`、`PUT /users/:id`、`DELETE /users/:id`、`POST /users/:id/reset-password`（写操作仅 `super_admin`）
  - 系统设置：`GET /settings`、`PUT /settings/:key`，仅保留 4 项真实生效：`siteName`（站点名称）、`slogan`（首页标语）、`showKcal`（前台显示热量）、`uploadLimit`（图片大小上限 MB，1~20）

所有列表接口都返回 `{ items, total, page, pageSize }`（部分统计接口除外）。

## 业务规则要点

- 字典五维度：分类、口味、菜品类型（带推荐角色 `slot`：staple / meat / veg / soup / dessert / other）、主要食材（带「海鲜」标识 `isSeafood`）、适用场景。难度 / 辣度仍为固定枚举。
- 前台自定义的新选项一律先 `pending`，后台审核通过后才会出现在筛选、推荐和食谱可选项里。
- 方案 A：提交 / 修改食谱时引用的分类、口味、菜品类型、食材、场景都必须是 `approved` 状态，否则返回 400 并提示等待审核。
- 前台与后台的 token 互相隔离（payload 里 `typ: user | admin`），互相调用对方的受保护接口都会 401。
- 后台角色：`super_admin`（全部）、`editor`（除管理员管理外的写操作）、`guest`（只读）。不能停用/删除当前登录自己；不能删掉最后一个启用的 super_admin。
- 食谱审核通过后，投稿状态变为 `approved` 并记录 `reviewed_by_admin_id / reviewed_at / approved_dish_id`；详情接口会返回 `submittedAt`、`rejectReason`、`canEdit/canDelete` 等给前端。

## 图片上传说明

- 推荐先调 `POST /api/upload/image` 上传图片拿到 `url`，再提交食谱 / 菜品时只传这个 URL（数据库存的是路径，不是 base64）。
- 前端上传前可以用 canvas 压缩成 webp 再 FormData 上传（与现在前端 `ImageCompressor` 行为一致）。
- `uploads/` 目录通过 Express 静态托管：`http://localhost:3000/uploads/...`。

## 联调提示

- 前台开发服务器（5173）和后台（5174）已在 `.env` 的 `CORS_ORIGIN` 白名单里；如果改了端口记得更新 `.env`。
- 启动日志出现 `无法连接 MySQL` 时，先确认 phpStudy 的 MySQL 已启动且端口是 3308、`.env` 里账号密码正确。
- 两家前端（前台 5173、后台 5174）已经改用这里的接口；原有的 `manner-system/src/mock/data.js` 仅保留字典维度/推荐角色等界面常量，`food_dictionary/public/api/dishes.json` 已不再被页面使用。
- 图片上传接口：`POST /api/upload/image` 使用 `multipart/form-data` 的 `file` 字段，前端默认先压缩成 webp 再上传，数据库只保存 `/uploads/...` 路径；大小上限读取后台「系统设置」的 `uploadLimit`。
- 账号数据：前台默认账号 `admin / 123456` 保存在 `app_user`；后台管理员在 `admin_user`（admin / editor / guest，密码均为 123456）。
