# 一日食光 · 后端（Express + MySQL）

后端接口服务，运行在 **http://localhost:3000**，数据库为 phpStudy 的 MySQL 5.7.26（端口 **3306**，数据库 `food_dictionary`）。前台（`food_dictionary`，5173）和后台（`manner-system`，5174）都已接入本接口，完整流程「注册/登录 → 上传食谱（图片上传 + 字典自定义）→ 后台审核 → 通过后写入菜品库 → 前台展示」已跑通。两个前端默认使用相对路径 `/api`、`/uploads`，由各自的 Vite 代理转发到本服务（开发/预览）或由 Nginx 同源反代（部署），无需在前端写死 localhost。

## 文档与脚本

- 数据库设计：[docs/database-design.md](docs/database-design.md)
- 数据库结构与数据脚本（Navicat 导出）：[sql/food_dictionary.sql](sql/food_dictionary.sql)（不含 `CREATE DATABASE`/`USE`，需先创建并选中 `food_dictionary` 库再运行；会 `DROP TABLE` 重建并覆盖现有数据）
- 一键导入版：[sql/food_dictionary_init.sql](sql/food_dictionary_init.sql)（开头已加 `CREATE DATABASE IF NOT EXISTS` 与 `USE`，可直接对整个 MySQL 连接运行；项目根目录 `Food_Dictionary/` 下也保留了一份副本 `food_dictionary_init.sql`；同样会 `DROP TABLE` 重建并覆盖数据；所有文档的“初始数据”均以本文件为准）
- 字段说明：[../food_dictionary/docs/dish-attributes.md](../food_dictionary/docs/dish-attributes.md)

## 启动

```bash
cd backend
npm install
# 首次：在 Navicat 里右键连接 →「运行 SQL 文件」→ 选择 sql/food_dictionary_init.sql（一键建库+导入，会重建表，仅开发库/空库）
npm start         # node src/index.js
# 或开发模式（自动重启）：npm run dev
```

连接配置在 `.env`（模板见 `.env.example`）：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 接口端口 |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | MySQL 地址 |
| `DB_USER` / `DB_PASSWORD` | `root` / 占位符 `your_mysql_password` | 本机 phpStudy 的账号密码（项目本机 `.env` 里是 `root / 123456`） |
| `DB_NAME` | `food_dictionary` | 数据库名 |
| `JWT_SECRET` | 本地演示密钥 | 上线务必更换 |
| `JWT_USER_EXPIRES` / `JWT_ADMIN_EXPIRES` | `7d` / `12h` | 前台 / 后台 token 有效期 |
| `CORS_ORIGIN` | `http://localhost:5173,http://localhost:5174`（模板默认） | 允许跨域的前端地址（逗号分隔，留空=允许所有来源）。仅当前端直连后端（设置了 `VITE_API_BASE_URL`）时才用到；开发/预览经 Vite 代理属于同源请求。本机 `.env` 里还额外加了 `127.0.0.1` 的两个地址 |
| `UPLOAD_MAX_MB` | `10` | 单张图片大小上限的兜底值（MB）；后台「系统设置」里的图片大小上限优先 |

## 初始数据与默认账号（来自 food_dictionary_init.sql）

| 角色 | 账号 | 密码 | 说明 |
| --- | --- | --- | --- |
| 后台管理员 | `admin` | `123456` | 超级管理员（`super_admin`），初始仅此 1 个后台账号 |
| 前台用户 | `admin` | `123456` | 昵称 admin，密保问题「你最喜欢的菜是什么？」 |
| 前台用户 | `cooper` | `123456` | 昵称 cooper，密保问题「你的生日是几月几号？」 |

所有种子账号的密码都是 `123456`，对应数据库里存的是 bcrypt 哈希（不是明文）。

`food_dictionary_init.sql` 的初始数据：`admin_user` 1 条、`app_user` 2 条、`dictionary_item` 40 条（分类 6、口味 8、菜品类型 7、主要食材 11、适用场景 8；含 1 项已驳回、1 项已停用示例）、`tag` 21 条、`dish` 18 条（全部上架）、`recipe_submission` 0 条、`sys_setting` 4 条；关联表 `dish_category` 27、`dish_ingredient` 40、`dish_scene` 46、`dish_tag` 36、`dish_material` 89、`dish_step` 85、`dish_tip` 35；互动表 `user_like` 1、`user_favorite` 1、`user_browse_history` 6（均为 `cooper` 的演示数据）。

## 接口一览（统一前缀 `/api`，返回格式 `{ code, message, data }`）

- 基础：`GET /api/health`（检测数据库连接）
- 站点设置：`GET /api/settings`（公开，返回 `siteName / slogan / showKcal / uploadLimit` 四项）
- 前台认证与资料（`/api/auth`）
  - `POST /register`：请求字段 `username`（登录账号，2~16 位中文/字母/数字/下划线，需唯一）、`nickname`（昵称，1~12 字）、`password`、`confirmPassword`、`securityQuestion`、`securityAnswer`；响应中返回 `{ token, user }`
  - `POST /login`、`GET /me`（需 token）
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
  - `POST /`：提交食谱（默认 `pending`，可引用 `approved` 或 `pending` 字典项；`rejected` / `disabled` 会被拒绝）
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
  - 食谱审核：`GET /recipes`、`GET /recipes/:id`、`POST /recipes/:id/approve`、`POST /recipes/:id/reject`、`DELETE /recipes/:id`（驳回必须填原因；通过时在一个事务里写入菜品，并挂好分类、口味、类型、食材、场景、食材清单、步骤、小贴士，同时记录审核人和审核时间；删除投稿只允许「待审核 / 已驳回 / 已通过但对应菜品已被删除」，已通过且菜品仍在时返回 409，需先在菜品管理删除对应菜品）
  - 字典管理：`GET /dictionaries`、`GET /dictionaries/:id/dishes`（查询关联菜品）、`POST /dictionaries`、`PUT /dictionaries/:id`、`DELETE /dictionaries/:id`（任意状态可删，但存在关联菜品时返回 409 并提示先删除菜品）、`POST /dictionaries/:id/approve|reject|disable|enable`
  - 前台用户：`GET /app-users`、`GET /app-users/:id`（含上传的食谱和统计）、`PATCH /app-users/:id/status`、`DELETE /app-users/:id`（事务内先删除该用户的投稿记录，再删除用户；审核通过生成的菜品保留，`dish.source_submission_id` 自动置空）
  - 管理员管理：`GET /users`、`GET /users/:id`、`POST /users`、`PUT /users/:id`、`DELETE /users/:id`、`POST /users/:id/reset-password`（写操作仅 `super_admin`）
  - 系统设置：`GET /settings`、`PUT /settings/:key`，仅保留 4 项真实生效：`siteName`（站点名称）、`slogan`（首页标语）、`showKcal`（前台显示热量）、`uploadLimit`（图片大小上限 MB，1~20）

所有列表接口都返回 `{ items, total, page, pageSize }`（部分统计接口除外）。

## 业务规则要点

- 字典五维度：分类、口味、菜品类型（带推荐角色 `slot`：staple / meat / veg / soup / dessert / other）、主要食材（带「海鲜」标识 `isSeafood`）、适用场景。难度 / 辣度仍为固定枚举。
- 前台自定义的新选项一律先 `pending`，后台审核通过后才会出现在筛选、推荐和食谱可选项里。
- 提交 / 修改食谱时允许引用 `approved` 或 `pending` 状态的字典项；后台「通过食谱审核」时会再次校验引用的分类、口味、菜品类型、食材、场景，必须全部为 `approved`，否则返回 400 并提示「请先到字典管理处理」。
- 前台与后台的 token 互相隔离（payload 里 `typ: user | admin`），互相调用对方的受保护接口都会 401。
- 后台角色：`super_admin`（全部）、`editor`（除管理员管理外的写操作）、`guest`（只读）。不能停用/删除当前登录自己；不能删掉最后一个启用的 super_admin。
- 食谱审核通过后，投稿状态变为 `approved` 并记录 `reviewed_by_admin_id / reviewed_at / approved_dish_id`；详情接口会返回 `submittedAt`、`rejectReason`、`reviewedBy`、`reviewedAt`、`approvedDishId` 等字段；前端按状态与 `approvedDishId` 判断能否编辑/删除，后端删除接口也会再次校验（已通过且菜品仍存在的投稿返回 409）。

## 图片上传说明

- 推荐先调 `POST /api/upload/image` 上传图片拿到 `url`，再提交食谱 / 菜品时只传这个 URL（数据库存的是路径，不是 base64）。
- 前端上传前用 canvas 压缩成 webp（实现位于 `food_dictionary/src/utils/image.js`、`manner-system/src/utils/image.js`，由各自的 `ImageUploader.vue` 转成 File 后用 FormData 上传）。
- `uploads/` 目录通过 Express 静态托管：`http://localhost:3000/uploads/...`。

## 联调提示

- 开发/预览时两个前端通过 Vite 代理把 `/api`、`/uploads` 转发到 3000 端口（同源请求，不依赖 CORS）；只有在前端 `.env.production` 里设置 `VITE_API_BASE_URL` 直连后端时，才需要把前端地址加入 `CORS_ORIGIN`（`.env.example` 模板为 localhost，本机 `.env` 另含 `127.0.0.1`）。如果改了前端或后端端口，记得同步更新 Vite 代理目标和 `CORS_ORIGIN`。
- 启动日志出现 `无法连接 MySQL` 时，先确认 phpStudy 的 MySQL 已启动且端口是 3306、`.env` 里账号密码正确。
- 两家前端（前台 5173、后台 5174）已经全部改用这里的接口；`manner-system/src/mock/data.js` 现在只保留字典维度与推荐角色常量（`DICTIONARY_DIMENSIONS` / `SLOT_OPTIONS` / `SLOT_LABEL`，供 `MyDictionary.vue` 使用），旧静态数组与遗留的 `MyCategories.vue` 已删除；`food_dictionary/public/api/dishes.json` 等静态演示数据也已删除，以数据库初始数据为唯一数据源。
- 图片上传接口：`POST /api/upload/image` 使用 `multipart/form-data` 的 `file` 字段，前端默认先压缩成 webp 再上传，数据库只保存 `/uploads/...` 路径；大小上限读取后台「系统设置」的 `uploadLimit`。
- 账号数据：前台默认账号 `admin / 123456`、`cooper / 123456` 保存在 `app_user`；后台管理员初始只有 `admin / 123456`（`admin_user`），其他角色可在后台「管理员管理」中新增。
