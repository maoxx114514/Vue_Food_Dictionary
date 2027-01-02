# 数据库设计文档

数据库：`food_dictionary`，MySQL 5.7，字符集 `utf8mb4`，存储引擎 InnoDB。唯一初始化脚本为 [`../sql/food_dictionary_init.sql`](../sql/food_dictionary_init.sql)。脚本开头会 `DROP DATABASE IF EXISTS food_dictionary` 后重建，执行前请注意备份已有数据。

## 一、表清单（共 12 张）

| 表 | 作用 |
| --- | --- |
| admin_user | 后台管理员 |
| app_user | 前台用户 |
| dictionary_item | 字典项（仅口味 flavors、场景 scenes） |
| dish | 菜品主表 |
| dish_scene | 菜品-场景关联 |
| dish_material | 菜品所需食材 |
| dish_step | 烹饪步骤 |
| dish_tip | 小贴士 |
| recipe_submission | 前台投稿食谱 |
| user_like | 点赞 |
| user_favorite | 收藏 |
| user_browse_history | 浏览记录 |

## 二、核心表字段

### admin_user
`id`、`username`（唯一）、`password_hash`、`display_name`、`status`（1 启用 / 0 禁用）、`last_login_at`、`created_at`。无角色字段，所有管理员权限相同。

### app_user
`id`、`username`（唯一）、`password_hash`、`nickname`、`avatar`（默认 `/icons/1f464.svg`）、`security_question`、`security_answer_hash`、`status`、`created_at`、`updated_at`。

### dictionary_item
`id`、`dim`（枚举 `flavors` / `scenes`）、`name`、`description`、`sort_no`、`created_at`、`updated_at`；`(dim,name)` 唯一。没有状态、审核、角色、slot、海鲜等字段。

### dish
`id`、`name`（唯一）、`icon`（默认 `/icons/1f37d.svg`，无图时的 SVG 兜底图标）、`image_url`（菜品图片地址，默认空字符串，初始 18 道菜均为 `/uploads/202612/*.webp`）、`flavor_id`（外键 → dictionary_item）、`kcal`、`minutes`、`is_on_shelf`、`source_submission_id`（投稿生成的菜品记录来源投稿 id）、`created_at`、`updated_at`。

菜的其余信息在子表：场景（dish_scene）、食材（dish_material）、步骤（dish_step）、小贴士（dish_tip）。没有分类、菜品类型、难度、辣度、价格、标签、主要食材等字段。

### dish_scene
`dish_id`、`dictionary_item_id`，联合主键；`dish_id` 外键级联删除。

### dish_material
`id`、`dish_id`、`name`、`amount`、`sort_no`（输入顺序）。

### dish_step
`id`、`dish_id`、`step_no`、`content`。

### dish_tip
`id`、`dish_id`、`tip_no`、`content`。

### recipe_submission
`id`、`submitter_user_id`、`status`（pending / approved / rejected）、`name`、`icon`、`image_url`（上传的菜品图片地址，默认空字符串）、`flavor_id`、`kcal`、`minutes`、`scenes_json`、`materials_json`、`steps_json`、`tips_json`、`reject_reason`、`reviewed_by_admin_id`、`approved_dish_id`、`created_at`、`updated_at`、`reviewed_at`。JSON 列用 TEXT 保存 JSON 字符串；审核通过时 `image_url` 会原样写入生成的 `dish.image_url`。

### 互动表
- user_like / user_favorite：`id`、`user_id`、`dish_id`、`created_at`，`(user_id,dish_id)` 唯一，均级联删除。
- user_browse_history：`id`、`user_id`、`dish_id`、`viewed_at`；每个用户最多保留最近 10 条（由后端 interactionService 维护）。

## 三、初始数据（food_dictionary_init.sql）

| 表 | 行数 |
| --- | --- |
| admin_user | 1 |
| app_user | 2 |
| dictionary_item | 14 |
| dish | 18 |
| dish_scene | 46 |
| dish_material | 89 |
| dish_step | 85 |
| dish_tip | 35 |
| recipe_submission | 0 |
| user_like | 1 |
| user_favorite | 1 |
| user_browse_history | 10 |

账号：
- 后台：admin / 123456（显示名「董重阳」）
- 前台：admin / 123456；cooper / 123456

字典项：
- 口味（flavors）：清淡、咸鲜、酸甜、香辣、甜香、麻辣
- 场景（scenes）：早餐、午餐、晚餐、夜宵、下午茶、下饭、减脂、宴客

菜品：18 道，全部 `is_on_shelf = 1`，每道菜至少关联 1 个场景，并配有食材、步骤、小贴士。

## 四、导入方式

命令行：

```bash
mysql -u root -p < nodejs/sql/food_dictionary_init.sql
```

Navicat：新建连接后运行该 SQL 文件（或在查询窗口整段执行）。导入完成后可直接启动后端 `npm run dev`，由 `index.js` 在启动前执行 `pingDb()` 检查连接。

## 五、设计说明

- 采用「字典表 + 关联表」的方式管理口味与场景：后台可以继续新增、改名、删除口味和场景，菜品的口味通过 `flavor_id` 关联，场景通过 `dish_scene` 多对多关联。
- 关联菜品不允许删除字典项（后端返回 409 并附带关联菜品列表）。
- 食谱审核通过时在事务中创建 dish（包含 `icon`、`image_url`）、场景、食材、步骤、小贴士，并回填 `recipe_submission.approved_dish_id`；驳回时不再填写原因，`reject_reason` 保持为空字符串。
- 所有表使用 InnoDB 并设置必要的外键与级联规则，删除菜品会自动清理关联数据。
