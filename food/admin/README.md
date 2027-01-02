# 一日食光后台（manner-system）

Vue 3 + Vite + Element Plus 的管理端，使用暗色终端风界面，通过 `/api/admin/*` 管理数据库中的数据。端口 5174，预览端口 4174。

## 运行

```bash
npm install
npm run dev      # http://localhost:5174
npm run build
```

后端地址：`http://localhost:3000`（Vite 代理 `/api`、`/icons`、`/uploads`）。数据库初始化见 `../backend/sql/food_dictionary_init.sql`。

登录账号：`admin / 123456`（脚本中只有这一个管理员，显示名「董重阳」）。后台已经取消角色区分，登录后即可使用全部功能。

## 目录结构

```
src/
├── main.js
├── router.js                # 路由与登录守卫
├── style.css                # 暗色主题
├── api/index.js             # 后台接口封装
├── utils/index.js           # 图标、normalize、payload、登录态
├── utils/request.js         # Axios 实例
└── components/
    ├── Login.vue
    ├── Home.vue             # 顶栏 + 侧栏布局
    ├── ImageUploader.vue    # 菜品图片上传组件
    └── subcomponents/
        ├── MyAside.vue      # 导航菜单
        ├── MyHeader.vue     # 顶栏
        ├── MyDashboard.vue  # 数据概览
        ├── MyDishes.vue     # 菜品管理
        ├── MyDictionary.vue # 口味/场景字典管理
        ├── MyRecipeAudit.vue # 食谱审核
        ├── MyUsers.vue      # 管理员管理
        └── MyAppUsers.vue   # 前台用户管理
```

## 页面功能

| 页面 | 功能 |
| --- | --- |
| 数据概览 | 菜品总数、已上架、口味数量、场景数量、前台用户、管理员；口味分布、场景分布；最新 6 道菜品；食谱审核统计 |
| 菜品管理 | 搜索、分页；新增/编辑弹窗；上下架开关；删除。表单字段仅：名称、图标、菜品图片（选填，本地文件上传）、口味、场景、热量、耗时、所需食材、烹饪步骤、小贴士、上架状态 |
| 字典管理 | 口味、场景两个 Tab；搜索；新增、编辑、删除；删除有关联菜品时弹出关联菜品列表并阻止删除 |
| 食谱审核 | 状态筛选、关键词搜索、分页；查看详情；通过（生成菜品并上架）、驳回（填写原因）、删除 |
| 管理员管理 | 新增、编辑、启用/停用、重置密码、删除；无角色选择；不能删除或停用当前登录账号 |
| 前台用户 | 列表、详情（含上传食谱数）、启用/停用、删除 |

## 已移除的功能

- 角色权限：不再有 super_admin / editor / guest，不再用 `canWrite` / `isSuperAdmin` 控制按钮，后端也没有 `requireAdminWriter` / `requireSuperAdmin`。
- 字典审核/启停：不再有 pending、rejected 状态、审核按钮或驳回原因。
- 系统设置：不再有站点名称/标语/热量显示等设置页与接口（保留项删除）。
- 图片压缩：不做 Canvas 压缩/WebP 转换/Base64；改为基础文件上传（`src/components/ImageUploader.vue`），调用 `/api/admin/upload/image`，jpg / png / webp、单张≤5MB，返回的 `/uploads/...` 地址写入菜品 `image_url`；`icon` 只在图片为空时显示为 SVG 兜底图标。
- 旧版 mock 页面 `MyCategories.vue`、`mock/data.js`、`EmojiIcon.vue`、`MySettings.vue` 已删除。

## 初始数据统计（food_dictionary_init.sql）

管理员 1、前台用户 2、字典 14（口味 6 + 场景 8）、菜品 18（全部上架）、菜品-场景 46、所需食材 89、步骤 85、小贴士 35、投稿 0、点赞 1、收藏 1、浏览记录 10、无系统设置表。

## 后台接口（前缀 /api/admin）

- 认证：`POST /auth/login`、`GET /auth/me`、`POST /auth/logout`
- 概览：`GET /dashboard`
- 菜品：`GET/POST /dishes`、`GET/PUT/DELETE /dishes/:id`、`PATCH /dishes/:id/status`
- 字典：`GET/POST /dictionaries`、`GET/PUT/DELETE /dictionaries/:id`、`GET /dictionaries/:id/dishes`
- 食谱审核：`GET /recipes`、`GET /recipes/:id`、`POST /recipes/:id/approve`、`POST /recipes/:id/reject`、`DELETE /recipes/:id`
- 管理员：`GET/POST /users`、`PUT/DELETE /users/:id`、`POST /users/:id/reset-password`
- 前台用户：`GET /app-users`、`GET /app-users/:id`、`PATCH /app-users/:id/status`、`DELETE /app-users/:id`
- 图片上传：`POST /api/admin/upload/image`（multipart 字段 `file`，jpg / png / webp，≤5MB）
