# 一日食光（Food Dictionary）· 全栈项目总览

一个完整的「菜品发现 + 食谱分享 + 后台审核」项目，包含三部分：

| 目录 | 说明 | 技术栈 |
| --- | --- | --- |
| [Food_Dictionary/food_dictionary](Food_Dictionary/Food_Dictionary/food_dictionary/README.md) | **前台**（5173）：登录注册、首页、智能随机抽菜、全部餐食、上传食谱、个人中心 | Vue 3 + Vue Router + Pinia + Element Plus + Axios |
| [Food_Dictionary/manner-system](Food_Dictionary/Food_Dictionary/manner-system/README.md) | **管理后台**（5174）：数据概览、菜品、食谱审核、字典管理、管理员、前台用户、系统设置 | Vue 3 + Vue Router + Element Plus + Axios（暗色终端风格） |
| [Food_Dictionary/backend](Food_Dictionary/Food_Dictionary/backend/README.md) | **接口服务**（3000）：认证、字典、菜品、互动、图片上传、食谱投稿、后台审核与设置 | Node.js + Express + mysql2 + JWT |

后端数据库为 MySQL 5.7（phpStudy，端口 **3308**，库名 `food_dictionary`）；两个前端都通过 Vite 代理把 `/api`、`/uploads` 转发到 `http://localhost:3000`，开发时不需要配置跨域（CORS）。完整流程已跑通：

> 注册/登录 → 上传食谱（multipart 图片上传 + 自定义字典选项）→ 后台审核食谱与字典 → 审核通过自动写入菜品库 → 前台首页 / 全部餐食 / 智能推荐可见。

## 快速启动

按顺序启动三个服务：

```bash
# 1. 启动 MySQL（phpStudy），并在 Navicat 里对 food_dictionary 运行 backend/sql/init.sql（首次会重建表）
# 2. 后端（端口 3000，数据库 3308）
cd Food_Dictionary/Food_Dictionary/backend
npm install
copy .env.example .env    # 改成你的 MySQL 密码（本机为 123456）
npm start                 # 或 npm run dev
# 3. 前台（端口 5173）
cd ../food_dictionary
npm install
npm run dev
# 4. 后台（端口 5174）
cd ../manner-system
npm install
npm run dev
```

访问地址：前台 `http://localhost:5173`，后台 `http://localhost:5174`。两个前端均已开启 `host: 0.0.0.0`，同一局域网的其他设备可用 `http://你的局域网IP:5173` / `:5174` 访问。

## 默认演示账号

| 角色 | 账号 | 密码 | 说明 |
| --- | --- | --- | --- |
| 管理后台 | `admin` | `123456` | 超级管理员（`super_admin`） |
| 管理后台 | `editor` | `123456` | 编辑（`editor`），除管理员管理外可写 |
| 管理后台 | `guest` | `123456` | 只读访客（默认停用） |
| 前台用户 | `admin` | `123456` | 密保问题「你最喜欢的菜是什么？」，答案「番茄炒蛋」 |

注册页会要求分别填写**账号**和**昵称**；密码只限制最少 6 位。

## 主要功能

- **前台**：注册/登录/密保找回密码、首页轮播与分类菜品、智能推荐（三菜一汤 / 外卖，按人数、预算、时长、忌口、口味偏好抽菜）、全部餐食多维筛选、点击菜品查看烹饪教学、点赞/收藏/浏览记录、上传与编辑食谱（食材、动态烹饪步骤、小贴士、菜品图片上传、自定义字典选项）、个人中心（昵称/头像/改账号/改密码/我的食谱）。
- **后台**：食谱审核（通过时事务写入菜品库、驳回必须填原因）、五维度字典管理（分类/口味/菜品类型[推荐角色]/主要食材[海鲜标记]/适用场景，用户自定义项待审核）、菜品 CRUD 与上下架、管理员管理、前台用户管理与启停、数据概览、4 项真实生效的系统设置（站点名称、首页标语、前台显示热量、图片上传上限）。
- **后端**：JWT 双体系（前台/后台 token 互相隔离）、bcrypt 密码与密保答案哈希、图片压缩（前端 canvas 转 webp）后通过 `POST /api/upload/image` 上传、multipart 存储到 `uploads/`、参数校验与统一 `{ code, message, data }` 响应。

## 其他文档

- [数据库设计说明](Food_Dictionary/Food_Dictionary/backend/docs/database-design.md)
- [数据库初始化 SQL（建库建表 + 演示数据）](Food_Dictionary/Food_Dictionary/backend/sql/init.sql)
- [菜品属性字段说明](Food_Dictionary/Food_Dictionary/food_dictionary/docs/dish-attributes.md)

## 备注

工作区根目录的 `index.html`、`style.css`、`app.js`、`assets/` 是最初的**纯 HTML 静态原型**（无构建步骤），仅作保留参考；实际使用的是上面的三个工程目录。
