# 一日食光前台（vuejs）

Vue 3 + Vite + Pinia + Element Plus 的用户端页面，数据全部来自后端 API。全站采用蔚蓝档案风格：蓝白天空、点阵斜纹与圆环背景，纸张卡片，蓝青渐变按钮与矢量食物装饰。开发端口 5173，预览端口 4173。

## 入口文件

浏览器入口是 `index.html`，它加载 `src/main.js` 创建 Vue 应用并挂载根组件 `src/App.vue`；`src/App.vue` 只渲染 `<RouterView>`，具体页面由 `src/router/index.js` 决定。访问 `/home/index` 时，路由先渲染 `components/menu/Menu.vue` 顶栏导航，再在布局内渲染首页 `components/home/Home.vue`。

首页 `Home.vue` 只负责数据和状态组合，画面由 `Banner.vue`（轮播图）、`Tabs.vue`（口味切换）、`List.vue`（菜品列表）和公共弹窗 `Popup.vue` 组成。

## 运行

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 产物在 dist/
```

先启动后端（`../nodejs`，3000）和 MySQL，并导入 `../nodejs/sql/food_dictionary_init.sql`。

## 目录结构

```
index.html                   # 浏览器入口，加载 src/main.js
src/
├── main.js                  # 应用入口（Pinia、路由、Element Plus 中文、恢复登录态）
├── App.vue                  # 根组件（只显示路由页面）
├── style.css                # 蔚蓝档案风全局主题（Element Plus 覆盖、导航、页脚）
├── router/
│   ├── index.js             # 路由表
│   └── guard.js             # 登录守卫
├── store/
│   ├── user.js              # 登录、资料、用户名、密码
│   ├── dish.js              # 菜品列表
│   ├── dict.js              # 口味 / 场景
│   ├── filter.js            # 全部餐食筛选（口味、场景、关键词）
│   ├── action.js            # 点赞、收藏、浏览记录
│   └── recipe.js            # 我的食谱
├── api/
│   ├── request.js           # Axios 实例、token 和错误处理
│   ├── user.js              # 登录、注册、个人资料接口
│   ├── dish.js              # 菜品接口
│   ├── dict.js              # 口味 / 场景接口
│   ├── action.js            # 点赞、收藏、浏览记录接口
│   ├── recipe.js            # 我的食谱接口
│   └── upload.js            # 图片上传接口
├── utils/
│   ├── config.js            # 接口地址、头像和图标选项
│   └── format.js            # 图片地址与菜品/食谱/字典数据整理
├── data/
│   └── questions.js         # 密保问题
└── components/
    ├── menu/
    │   ├── Menu.vue             # 顶栏导航 + 布局
    │   ├── Svg_Home.vue         # 首页菜单图标
    │   ├── Svg_Sparkle.vue      # 智能推荐菜单图标
    │   ├── Svg_MenuGrid.vue     # 全部餐食菜单图标
    │   └── Svg_Upload.vue       # 上传食谱菜单图标
    ├── home/
    │   ├── Home.vue             # 首页：组合轮播图、口味切换、菜品列表
    │   ├── Banner.vue           # 轮播图
    │   ├── Tabs.vue             # 口味切换
    │   └── List.vue             # 菜品列表（加载、错误、空状态、卡片）
    ├── recommend/
    │   └── Recommend.vue        # 智能推荐
    ├── all/
    │   └── All.vue              # 全部餐食
    ├── upload/
    │   ├── Upload.vue           # 上传/编辑食谱
    │   └── Image.vue            # 图片上传组件（选择、上传、预览、移除）
    ├── login/
    │   ├── Auth.vue             # 认证页蔚蓝档案风背景、矢量食物动画与纸张卡片堆叠
    │   ├── Login.vue
    │   ├── Register.vue
    │   └── Forgot.vue
    ├── user/
    │   └── User.vue             # 个人中心
    └── common/
        ├── Card.vue             # 菜品卡片
        └── Popup.vue            # 烹饪教学弹窗
```

## 页面功能

| 路由 | 说明 |
| --- | --- |
| `/login` `/register` `/forgot` | 登录、注册、密保找回密码 |
| `/home/index` | 首页：轮播图 + 最新菜品 + 按口味查看 |
| `/home/recommend` | 选择模式（三菜一汤 / 外卖）、不要辣、口味偏好 → 筛选候选菜品 → 随机抽取 |
| `/home/all` | 全部餐食：口味单选、场景多选、关键词搜索 |
| `/home/upload` | 上传 / 编辑食谱：菜品图片（选填）、口味、场景、所需食材、步骤、小贴士 |
| `/home/profile` | 个人中心：头像、昵称、用户名、密码、点赞、收藏、浏览记录、我的食谱；浏览记录时间与食谱审核状态以卡片顶部胶带显示，编辑、删除在卡片底部操作区 |

当前登录后顶部导航：首页、智能推荐、全部餐食、上传食谱；头像/昵称进入个人中心。

前台所有页面统一为蔚蓝档案风：背景使用蓝白天空、点阵、斜纹和圆环；内容卡片采用米白纸纹、小圆角、蓝色胶带和硬边偏移阴影；按钮、输入框、表格、标签、弹窗和分页统一为蓝青配色，食物与菜品保留矢量图标和漂浮动效。登录、注册、忘记密码页另有拉面、汉堡等矢量食物动画，三张卡片等尺寸，按“登录 → 注册 → 忘记密码”循环堆叠，画面只显示前面一张和右后方倾斜的一张。

## 与旧版的区别

- 只保留口味、场景两个字典维度；去掉了分类、菜品类型、主要食材维度、难度、辣度、参考价格、标签、自定义字典、系统设置、头像上传。
- 保留了基础图片上传：先调用 `/api/upload/image` 保存原图（jpg / png / webp，≤5MB），拿到 URL 后随食谱提交；去掉了原来的 Canvas 压缩、WebP 转换和 Base64 处理。
- 前台不再展示角色，字典审核已取消；用户上传的食谱仍需后台审核，审核状态会以彩色胶带显示在“我的食谱”卡片顶部。
- 菜品图片读取数据库 `image_url` 并通过 `/uploads/...` 显示；当 `image_url` 为空时，回退显示 `nodejs/public/icons` 中的 `icon` 本地 SVG 图标。

## 初始账号

- 前台 admin / 123456
- 前台 cooper / 123456
