# 一日食光后台（admin）

Vue 3 + Vite + Element Plus 的管理后台，界面采用蔚蓝档案风的蓝白纸张设计：点阵天空、胶带卡片、硬边阴影和蓝青渐变控件。登录页带矢量食物背景动画。端口 5174，预览端口 4174。

## 运行

```bash
npm install
npm run dev      # http://localhost:5174
npm run build
```

后端地址：`http://localhost:3000`（Vite 代理 `/api`、`/icons`、`/uploads`）。数据库初始化见 `../nodejs/sql/food_dictionary_init.sql`。

登录账号：`admin / 123456`（脚本中只有这一个管理员，显示名「董重阳」）。登录后即可使用全部后台功能。

## 目录结构

```
src/
├── main.js                  # 应用入口
├── router.js                # 路由与登录守卫
├── style.css                # 蔚蓝档案风全局主题与 Element Plus 覆盖
├── api/index.js             # 后台接口封装
├── utils/index.js           # 图标选项、数据整理、审核状态文字和标签颜色、登录信息
├── utils/request.js         # Axios 实例
└── components/
    ├── common/
    │   └── Chart_Card.vue           # 图表公共卡片外壳
    ├── layout/
    │   ├── Admin_Layout.vue         # 左侧菜单 + 顶部栏 + 内容区
    │   ├── Side_Menu.vue            # 左侧导航菜单
    │   └── Top_Header.vue           # 顶部栏和管理员信息
    ├── login/
    │   ├── Login.vue                # 登录页表单
    │   ├── Login_Background.vue     # 登录页背景装饰
    │   └── Svg_Star.vue             # 登录页星星装饰
    ├── dashboard/
    │   ├── Dashboard.vue            # 数据概览页
    │   ├── Stat_Cards.vue           # 顶部五张统计卡片
    │   ├── Flavor_Bar.vue           # 口味分布柱状图
    │   ├── Scene_Chart.vue          # 场景分布卡片（含悬停详情和图例）
    │   └── Svg_ScenePie.vue         # 场景分布圆环图 SVG
    ├── dishes/
    │   ├── Dishes.vue               # 菜品管理页
    │   ├── Dish_Table.vue           # 菜品表格
    │   ├── Dish_Form.vue            # 新增/编辑菜品弹窗
    │   └── Image_Upload.vue         # 菜品图片上传
    ├── recipes/
    │   ├── Recipes.vue              # 食谱审核页
    │   ├── Recipe_Table.vue         # 食谱表格
    │   └── Recipe_Detail.vue        # 食谱详情弹窗
    ├── tags/
    │   ├── Tags.vue                 # 标签管理页
    │   └── Tag_Form.vue             # 标签新增/编辑弹窗
    └── users/
        └── Users.vue                # 用户管理页
```

## 组件拆分约定

- 组件文件名统一采用“首字母大写 + 下划线”的短名字，例如 `Svg_Star.vue`、`Chart_Card.vue`、`Dish_Form.vue`；`Dashboard.vue`、`Dishes.vue` 这种只有一个单词的页面组件不需要下划线。
- 每个功能目录里的“页面组件”负责向接口取数据、处理搜索和分页、决定增删改查，例如 `Dishes.vue`、`Recipes.vue`、`Tags.vue`。
- 只负责显示或收集输入的部分拆成普通子组件，例如 `Dish_Table.vue`、`Dish_Form.vue`、`Recipe_Detail.vue`。子组件用 `props` 接收数据，用 `emit` 把点击事件交给页面组件，不直接发请求。
- 公共外壳放在 `common/`，后台布局放在 `layout/`，每个页面放在与功能同名的目录中。
- 每个 `.vue` 文件统一按 `<template>` 在上、`<script setup>` 在中、`<style scoped>` 在最下的顺序排列；文件最上面用 `<!-- [文件说明] ... -->` 写明用途。每个 `.js` 文件开头用 `//` 写明用途。
- 所有拆分都保留原来的样式类名和样式值，样式跟着对应的组件走，因此页面外观和交互与拆分前一致。

## 页面功能

| 页面 | 功能 |
| --- | --- |
| 数据概览 | 菜品总数、已上架菜品、口味数量、场景数量、用户数量；口味分布柱状图、场景分布扇形图 |
| 菜品管理 | 搜索、分页；新增/编辑弹窗；上下架开关；删除；菜品图片和名称分两列显示；导出表格（编号、名称、口味、场景、热量、耗时） |
| 食谱审核 | 按状态、关键词搜索和分页；查看详情；通过（生成并上架菜品）、驳回、删除 |
| 标签管理 | 口味、场景两个标签分类；搜索；新增、编辑、删除；有关联菜品时阻止删除 |
| 用户管理 | 搜索账号/昵称、按状态筛选、启用/停用、删除 |

## 已移除的后台页面

- 管理员管理页面已删除；
- 数据概览中的“最新菜品”列表已删除；
- 用户管理原来的详情弹窗、密保问题、上传食谱数量等额外内容已删除；
- 标签管理原来的关联菜品弹窗已删除，删除失败时直接提示原因。

对应的后端接口仍然保留，只是后台界面不再展示这些页面。

## 图片上传

菜品图片使用本地上传，保存到后端的 `uploads/` 目录，通过 `/uploads/...` 访问；支持 `jpg / png / webp`，单张不超过 `5MB`。没有上传图片时显示菜品图标。

## 初始数据统计（food_dictionary_init.sql）

管理员 1、前台用户 2、标签 14（口味 6 + 场景 8）、菜品 18（全部上架）、菜品-场景 46、所需食材 89、步骤 85、小贴士 35、投稿 0、点赞 1、收藏 1、浏览记录 10。

## 后台接口（前缀 /api/admin）

- 认证：`POST /auth/login`、`GET /auth/me`、`POST /auth/logout`
- 概览：`GET /dashboard`
- 菜品：`GET/POST /dishes`、`GET/PUT/DELETE /dishes/:id`、`PATCH /dishes/:id/status`
- 食谱审核：`GET /recipes`、`GET /recipes/:id`、`POST /recipes/:id/approve`、`POST /recipes/:id/reject`、`DELETE /recipes/:id`
- 标签：`GET/POST /dictionaries`、`GET/PUT/DELETE /dictionaries/:id`
- 用户：`GET /app-users`、`PATCH /app-users/:id/status`、`DELETE /app-users/:id`
- 图片上传：`POST /api/admin/upload/image`（multipart 字段 `file`，jpg / png / webp，≤5MB）
