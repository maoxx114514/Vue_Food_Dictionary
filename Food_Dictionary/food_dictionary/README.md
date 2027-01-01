# 一日食光前台（food_dictionary）

Vue 3 + Vite + Pinia + Element Plus 的用户端页面，数据全部来自后端 API。开发端口 5173，预览端口 4173。

## 运行

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 产物在 dist/
```

先启动后端（`../backend`，3000）和 MySQL，并导入 `../backend/sql/food_dictionary_init.sql`。

## 目录结构

```
src/
├── main.js                  # 应用入口（Pinia、路由、Element Plus 中文、恢复登录态）
├── App.vue
├── router.js                # 路由与登录守卫
├── style.css                # 全局样式
├── api/index.js             # 所有前台接口
├── utils/index.js           # 图标常量、normalize、头像选项
├── utils/request.js         # Axios 实例与 token
├── stores/
│   ├── user.js              # 登录、资料、用户名、密码
│   ├── dictionary.js        # 口味 / 场景
│   ├── dish.js              # 菜品列表与缓存
│   ├── filter.js            # 全部餐食筛选（口味、场景、关键词）
│   ├── interaction.js       # 点赞、收藏、浏览记录
│   └── recipe.js            # 我的食谱
├── data/
│   ├── dictionary.js        # 口味/场景种子（接口失败兜底）
│   ├── options.js           # 选项导出
│   └── securityQuestions.js # 密保问题
└── components/
    ├── Home.vue             # 顶栏布局
    ├── index.vue            # 首页
    ├── AllDishes.vue        # 全部餐食
    ├── Recommend.vue        # 随机推荐
    ├── UploadRecipe.vue     # 上传/编辑食谱
    ├── Profile.vue          # 个人中心
    ├── Login.vue / Register.vue / ForgotPassword.vue
    └── subcomponents/
        ├── DishCard.vue
        ├── DishTutorial.vue
        └── ImageUploader.vue  # 图片上传组件（选择、上传、预览、移除）
```

## 页面功能

| 路由 | 说明 |
| --- | --- |
| `/login` `/register` `/forgot` | 登录、注册、密保找回密码 |
| `/home/index` | 首页：轮播图 + 最新菜品 + 按口味查看 |
| `/home/recommend` | 选择模式（三菜一汤 / 外卖）、不要辣、口味偏好 → 筛选候选菜品 → 随机抽取 |
| `/home/all` | 全部餐食：口味单选、场景多选、关键词搜索 |
| `/home/upload` | 上传 / 编辑食谱：菜品图片（选填）、口味、场景、所需食材、步骤、小贴士 |
| `/home/profile` | 个人中心：头像、昵称、用户名、密码、点赞、收藏、浏览记录、我的食谱 |

当前登录后顶部导航：首页、智能推荐、全部餐食、上传食谱；头像/昵称进入个人中心。

## 与旧版的区别

- 只保留口味、场景两个字典维度；去掉了分类、菜品类型、主要食材维度、难度、辣度、参考价格、标签、自定义字典、系统设置、头像上传。
- 保留了基础图片上传：先调用 `/api/upload/image` 保存原图（jpg / png / webp，≤5MB），拿到 URL 后随食谱提交；去掉了原来的 Canvas 压缩、WebP 转换和 Base64 处理。
- 前台不再展示角色、审核（字典审核已取消）；后台管理只做数据增删改查。
- 菜品图片读取数据库 `image_url` 并通过 `/uploads/...` 显示；当 `image_url` 为空时，回退显示 `backend/public/icons` 中的 `icon` 本地 SVG 图标。

## 初始账号

- 前台 admin / 123456
- 前台 cooper / 123456
