# 一日食光 · 数据库设计（food_dictionary）

> 对应数据库脚本：[food_dictionary.sql](../sql/food_dictionary.sql)（Navicat 导出的结构 + 数据）  
> 适用环境：Windows + phpStudy（MySQL **5.7.26**，端口 **3306**），字符集 `utf8mb4`，排序规则 `utf8mb4_general_ci`，存储引擎 InnoDB。

数据库已接入并跑通：Express 后端（`backend/`，端口 3000）读写本库，前台（`food_dictionary`，5173）和后台（`manner-system`，5174）均已通过接口对接，完成「注册/登录 → 上传食谱（图片上传 + 字典自定义）→ 后台审核 → 通过写入菜品库 → 前台展示」全流程。本文档的初始数据以 `sql/food_dictionary_init.sql` 为准（与 `sql/food_dictionary.sql` 的数据一致）。

---

## 1. 文件说明

| 文件 | 作用 |
| --- | --- |
| `backend/sql/food_dictionary.sql` | Navicat 导出的结构 + 数据：17 张表（`admin_user`、`app_user`、`dictionary_item`、`tag`、`dish`、`dish_category`、`dish_ingredient`、`dish_scene`、`dish_tag`、`dish_material`、`dish_step`、`dish_tip`、`recipe_submission`、`user_like`、`user_favorite`、`user_browse_history`、`sys_setting`）、索引、27 个外键，以及当前开发数据（字典/账号/菜品/步骤/审核提交/系统设置）。**不含 `CREATE DATABASE` / `USE`**，需先在 Navicat 里创建并选中 `food_dictionary` 库再「运行 SQL 文件」；会 `DROP TABLE` 后重建并覆盖现有数据，只适合空库/开发库。 |
| `backend/sql/food_dictionary_init.sql` | 上述导出文件的一键导入版：开头新增 `CREATE DATABASE IF NOT EXISTS food_dictionary` 与 `USE food_dictionary`（并把 `app_user.avatar_value` 的默认值修正为 `👤`），可直接对整个连接运行；`Food_Dictionary/food_dictionary_init.sql` 是同一份副本。本文档与各 README 中的初始数据均以本文件为准。 |
| `backend/docs/database-design.md` | 本文档，说明表结构、关系、状态流转与接入方式。 |

---

## 2. 总体关系

```
admin_user ──审核──> recipe_submission ──通过后生成──> dish
                         │ 提交                         │
app_user ────────────────┘                              │
   │ 头像/昵称/密保                                      │ 分类 / 主要食材 / 适用场景
   ├──< user_like >──────────────────────────────────<──┤
   ├──< user_favorite >──────────────────────────────<──┤
   └──< user_browse_history >────────────────────────<──┤
                                                         │
dictionary_item（dim：categories / flavors / dish_types / ingredients / scenes）
   ├── 1 对 N：dish.flavor_id / dish.type_id
   ├── N 对 N：dish_category / dish_ingredient / dish_scene
   └── 可选角色：dish_types.slot（staple 主食 / meat 荤菜 / veg 素菜 / soup 汤品 / dessert 甜品 / other 其他）
   └── 可选标记：ingredients.is_seafood（「不要海鲜」忌口用）

dish ──< dish_tag >── tag
dish ──< dish_material（所需食材）
dish ──< dish_step（烹饪步骤，可自定义多步）
dish ──< dish_tip（小贴士）
```

核心思路：

1. **动态字典（`dictionary_item`）**：原来写死在 `src/data/options.js` 的分类、口味、菜品类型、主要食材、适用场景，统一放进一张字典表，用 `dim` 区分。
   - 状态：`approved` 已通过（前台筛选/推荐使用）、`pending` 待审核、`rejected` 已驳回、`disabled` 已停用。
   - 菜品类型额外有 `slot` 字段（推荐角色），智能推荐按角色搭配（例如三菜一汤：1 汤 + 尽量 1 荤 1 素 + 补足第 3 道），不再按名称写死。
   - 主要食材额外有 `is_seafood` 字段，智能推荐的「不要海鲜」忌口按此字段判断。
2. **菜品与教程拆表**：`dish` 存菜的基本信息；`dish_category`、`dish_ingredient`、`dish_scene` 存多选字典关系；`dish_tag` 存自由标签；`dish_material`、`dish_step`、`dish_tip` 存「所需食材 / 烹饪步骤 / 小贴士」，天然支持自定义多少步、多少条。
3. **审核提交独立表**：`recipe_submission` 存前台上传的食谱提交，带 `status`（待审核/已通过/已驳回）；用户提交内容先以 JSON 快照保存（`cats_json`、`ingredients_json`、`scenes_json`、`tags_json`、`materials_json`、`steps_json`、`tips_json`），审核通过后再转换成正式菜品写入 `dish` 等表。这样审核期间字典改动、菜品修改都不会破坏历史提交。
4. **用户互动**：点赞、收藏、浏览记录各一张表；浏览记录按 `(user_id, dish_id)` 唯一，重复浏览更新时间，展示时取最近 10 条。
5. **系统设置**：`sys_setting` 键值表，对应后台「系统设置」页的 4 个配置（站点名称 / 首页标语 / 前台显示热量 / 图片大小上限）。

---

## 3. 表结构

### 3.1 `admin_user` 后台管理员

| 列 | 类型 | 说明 |
| --- | --- | --- |
| `id` | INT UNSIGNED PK | 管理员 ID |
| `username` | VARCHAR(32) UNIQUE | 登录账号，如 `admin` |
| `password_hash` | VARCHAR(100) | bcrypt 密码哈希 |
| `display_name` | VARCHAR(32) | 显示名，如 董重阳 |
| `role` | VARCHAR(20) | `super_admin` / `editor` / `guest` |
| `status` | TINYINT(1) | 1 启用 / 0 停用 |
| `last_login_at` | DATETIME | 最后登录时间 |
| `created_at` | DATETIME | 创建时间 |

初始种子：只有 `admin`（超级管理员，密码 `123456`）。`editor` / `guest` 等角色可在后台「管理员管理」中新增或编辑；当前 `food_dictionary_init.sql` 未预置这两个账号。

### 3.2 `app_user` 前台注册用户

| 列 | 类型 | 说明 |
| --- | --- | --- |
| `id` | INT UNSIGNED PK | 用户 ID |
| `username` | VARCHAR(32) UNIQUE | 登录账号，2~16 位中文/字母/数字/下划线（注册时用户填写） |
| `password_hash` | VARCHAR(100) | bcrypt 密码哈希 |
| `nickname` | VARCHAR(32) | 昵称（1~12 字），注册时由用户单独填写 |
| `avatar_type` | TINYINT | 1=预设 SVG 图标（存图标关键字）/<br>2=图片（存 URL） |
| `avatar_value` | VARCHAR(255) | 图标关键字（如 `👤`）或头像图片 URL。注意：Navicat 导出时默认值 `👤` 会被转成 `?`，实际数据行仍是 `👤` |
| `security_question` | VARCHAR(100) | 密保问题（找回密码用） |
| `security_answer_hash` | VARCHAR(100) | 密保答案的 bcrypt 哈希 |
| `status` | TINYINT(1) | 1 正常 / 0 禁用 |
| `created_at` / `updated_at` | DATETIME | 创建 / 更新时间 |

初始种子：`admin`（昵称 admin，密保问题「你最喜欢的菜是什么？」）与 `cooper`（昵称 cooper，密保问题「你的生日是几月几号？」），密码均为 `123456`。`food_dictionary_init.sql` 初始共 2 个前台账号。

> 头像图片：数据库存图片 URL/相对路径而不是 base64（前端上传接口返回 `/uploads/...` 后保存该路径；预设头像存 emoji 关键字）。`emoji`/`avatar_value` 存原始 emoji 字符，前端由 `EmojiIcon` 映射为本地 SVG（兼容 Win7/8 等没有 emoji 字体的系统）。

### 3.3 `dictionary_item` 动态字典

| 列 | 类型 | 说明 |
| --- | --- | --- |
| `id` | INT UNSIGNED PK | 字典项 ID |
| `dim` | ENUM | `categories` 分类 / `flavors` 口味 / `dish_types` 菜品类型 / `ingredients` 主要食材 / `scenes` 适用场景 |
| `name` | VARCHAR(20) | 选项名，同一维度内唯一（`UNIQUE(dim, name)`） |
| `status` | ENUM | `approved` 已通过 / `pending` 待审核 / `disabled` 已停用 / `rejected` 已驳回 |
| `sort` | INT | 排序，小的在前 |
| `description` | VARCHAR(200) | 选项说明（前台「＋ 自定义」和后台审核里展示） |
| `slot` | ENUM 可空 | 仅 `dish_types` 使用：`staple` 主食 / `meat` 荤菜 / `veg` 素菜 / `soup` 汤品 / `dessert` 甜品 / `other` 其他 |
| `is_seafood` | TINYINT(1) | 仅 `ingredients` 使用：1=海鲜（「不要海鲜」忌口据此判断） |
| `created_via` | ENUM | `system` 系统种子 / `user` 前台自定义 / `admin` 后台新增 |
| `created_by_user_id` | INT FK → `app_user.id` | 前台提交的用户（可空） |
| `reviewed_by_admin_id` | INT FK → `admin_user.id` | 审核管理员（可空） |
| `reject_reason` | VARCHAR(255) | 驳回原因（可空） |
| `reviewed_at` | DATETIME | 审核时间（可空） |
| `created_at` / `updated_at` | DATETIME | 创建 / 更新时间 |

索引：`UNIQUE(dim, name)`、`KEY(dim, status, sort)`。

初始数据共 40 项：

| 维度 `dim` | 已通过（approved） | 待审核 / 驳回 / 停用 |
| --- | --- | --- |
| `categories` | 减脂、清淡、快手早餐、香辣、汤品、甜品 | 无 |
| `flavors` | 清淡、咸鲜、酸甜、香辣、甜香、麻辣 | 酸辣（rejected）、蒜香（disabled） |
| `dish_types` | 主食(staple)、荤菜(meat)、素菜(veg)、汤品(soup)、甜品(dessert)、卤味(meat)、快餐(other) | 无 |
| `ingredients` | 鸡肉、畜肉、水产(seafood)、蛋类、奶制品、豆类、蔬菜、菌菇、主食、薯类、海鲜(seafood) | 无 |
| `scenes` | 早餐、午餐、晚餐、夜宵、下午茶、下饭、减脂、宴客 | 无 |

**字典状态流转**

```
前台用户上传时「＋ 自定义」 ──> pending（待审核，可在上传表单选择并随食谱提交；但审核通过食谱前必须先转为 approved）
后台字典管理页审核:
  pending ──通过──> approved（前台筛选/推荐/下拉可选）
  pending ──驳回──> rejected（带 reject_reason）
  approved ──停用──> disabled（已有菜品仍可展示，但新筛选/新选择不再出现）
  disabled ──启用──> approved
  任意状态 ──删除──> 未被关联菜品引用时物理删除

被菜品关联的字典项不允许物理删除（删除接口返回 409 并列出关联菜品，需先到「菜品管理」删除这些菜品）；审核/驳回原因快照不会阻止删除。
```

**审核通过新选项时**：后台修改 `status='approved'`、`reviewed_by_admin_id`、`reviewed_at`；前台筛选和推荐只读取 `status='approved'` 的项，因此下一轮数据加载会自动生效。

### 3.4 `tag` 与 `dish_tag` 自由标签

| 表 | 列 | 说明 |
| --- | --- | --- |
| `tag` | `id` PK、`name` VARCHAR(20) UNIQUE | 自由标签（如 高蛋白、下饭、低卡、暖胃、秋冬…），初始 21 个（含少量测试标签，可在菜品/食谱中继续新增） |
| `dish_tag` | `dish_id`、`tag_id`、`sort_no`，PK(dish_id, tag_id) | 菜品与标签多对多，`sort_no` 保留标签展示顺序 |

### 3.5 `dish` 菜品

| 列 | 类型 | 说明 |
| --- | --- | --- |
| `id` | INT UNSIGNED PK | 菜品 ID |
| `name` | VARCHAR(50) UNIQUE | 菜名 |
| `emoji` | VARCHAR(16) | 本地 SVG 图标关键字（存原 emoji 字符，如 `🍗`；由前端 `EmojiIcon` 映射为本地 SVG） |
| `image_url` | VARCHAR(500) | 菜品图片地址，空则显示 emoji 图标 |
| `flavor_id` | INT FK → `dictionary_item.id`（flavors） | 口味（单选） |
| `type_id` | INT FK → `dictionary_item.id`（dish_types） | 菜品类型（单选，带 slot 推荐角色） |
| `difficulty` | VARCHAR(8) | 简单 / 中等 / 困难 |
| `spicy` | TINYINT | 辣度 0 不辣 / 1 微辣 / 2 中辣 / 3 特辣 |
| `price` | DECIMAL(8,2) | 参考价（元/份） |
| `kcal` | INT UNSIGNED | 热量（kcal） |
| `minutes` | INT UNSIGNED | 耗时（分钟） |
| `time_text` | VARCHAR(30) | 展示文字，如「约30分钟」 |
| `badge` | VARCHAR(30) | 角标，如「早餐」「15分钟」 |
| `is_on_shelf` | TINYINT(1) | 1 上架 / 0 下架（后台控制；前台只展示上架菜品） |
| `source_submission_id` | INT UNSIGNED UNIQUE 可空，FK → `recipe_submission.id` | 由哪条用户提交审核通过生成 |
| `created_at` / `updated_at` | DATETIME | 创建 / 更新时间 |

索引：`UNIQUE(name)`、`is_on_shelf`、`flavor_id`、`type_id`、`minutes`。  
菜品与字典、标签、教程的关系全部单独成表，改属性只需改关系表，不碰 `dish` 主表。

### 3.6 `dish_category` / `dish_ingredient` / `dish_scene`

| 表 | 列 | 说明 |
| --- | --- | --- |
| `dish_category` | `dish_id`, `dict_item_id`（PK 二者） | 菜品-分类（多选） |
| `dish_ingredient` | `dish_id`, `dict_item_id`（PK 二者） | 菜品-主要食材（多选） |
| `dish_scene` | `dish_id`, `dict_item_id`（PK 二者） | 菜品-适用场景（多选） |

三个 `dict_item_id` 均外键指向 `dictionary_item.id`（不限定 `dim`，由应用层保证对应维度），菜品删除时级联删除关系。

初始数据：分类关系 27 条、食材关系 40 条、场景关系 46 条。

### 3.7 `dish_material` / `dish_step` / `dish_tip` 烹饪教学

| 表 | 列 | 说明 |
| --- | --- | --- |
| `dish_material` | `id`, `dish_id`, `name` VARCHAR(60), `amount` VARCHAR(30), `sort_no` | 所需食材，按 `sort_no` 排序 |
| `dish_step` | `id`, `dish_id`, `step_no`, `content` VARCHAR(500)；`UNIQUE(dish_id, step_no)` | 烹饪步骤，**步数不限**，对应「可自定义添加步骤」 |
| `dish_tip` | `id`, `dish_id`, `sort_no`, `content` VARCHAR(500) | 小贴士，可多条 |

初始数据：所需食材 89 条、步骤 85 条、小贴士 35 条（全部来自 `food_dictionary_init.sql` 的 18 道初始菜品）。

### 3.8 `recipe_submission` 食谱审核提交

| 列 | 类型 | 说明 |
| --- | --- | --- |
| `id` | INT UNSIGNED PK | 提交 ID |
| `submitter_user_id` | INT FK → `app_user.id` | 提交用户 |
| `status` | ENUM | `pending` 待审核 / `approved` 已通过 / `rejected` 已驳回 |
| `name` | VARCHAR(50) | 食谱名 |
| `emoji` / `image_url` | VARCHAR | 图标 / 图片地址 |
| `flavor_id` / `type_id` | INT FK 可空 → `dictionary_item.id` | 提交时选的口味/类型（保存时映射到已存在的字典项；若是待审核新项，快照里保留名称，审批通过后会转成 approved 项再关联） |
| `difficulty` / `spicy` / `price` / `kcal` / `minutes` / `time_text` / `badge` | — | 菜品基础字段 |
| `cats_json` / `ingredients_json` / `scenes_json` / `tags_json` | JSON | 分类、食材、场景、标签的**名称快照**（JSON 数组） |
| `materials_json` / `steps_json` / `tips_json` | JSON | 所需食材 / 烹饪步骤 / 小贴士快照 |
| `reject_reason` | VARCHAR(500) | 驳回原因 |
| `reviewed_by_admin_id` | INT FK 可空 → `admin_user.id` | 审核人 |
| `submitted_at` / `reviewed_at` / `updated_at` | DATETIME | 提交 / 审核 / 更新时间 |
| `approved_dish_id` | INT UNSIGNED UNIQUE 可空，FK → `dish.id` | 通过后生成的菜品 ID |

索引：`UNIQUE(approved_dish_id)`、`KEY(status, submitted_at)`、`KEY(submitter_user_id, status)`。

> JSON 快照的必要性：用户提交后、管理员审核前，字典可能被新增/停用/改名，菜品内容也可能被编辑；把提交时的内容原样存进 JSON，审核通过时再转换成正式的关系表数据，既不会丢内容，也保留了历史记录。

### 3.9 用户互动表

| 表 | 列 | 说明 |
| --- | --- | --- |
| `user_like` | `user_id`, `dish_id`, `created_at`；PK(user_id, dish_id) | 点赞（再次点击取消，即删行） |
| `user_favorite` | `user_id`, `dish_id`, `created_at`；PK(user_id, dish_id) | 收藏 |
| `user_browse_history` | `user_id`, `dish_id`, `viewed_at`；PK(user_id, dish_id)，`KEY(user_id, viewed_at)` | 浏览记录：每道菜一行，重复浏览只是更新 `viewed_at`；页面展示按 `viewed_at DESC LIMIT 10` 取最近 10 条，超出可定期清理或用查询限制 |

初始演示数据：用户 `cooper`（`app_user.id=10`）点赞 1 条（菜品 20 番茄肥牛卷）、收藏 1 条（菜品 20）、浏览记录 6 条（菜品 2、3、7、13、20、22）。

### 3.10 `sys_setting` 系统设置

| 列 | 说明 |
| --- | --- |
| `setting_key` PK | 配置键，仅 4 项：`siteName` / `slogan` / `showKcal` / `uploadLimit` |
| `label` | 显示名称 |
| `setting_value` | 配置值（TEXT；布尔统一存 `true` / `false` 字符串，数字存数字字符串） |
| `value_type` | input / select / number / switch |
| `options_json` | 下拉选项 JSON 数组（预留，目前 4 项设置都未用到），可空 |
| `sort` | 排序 |
| `updated_at` | 更新时间 |

初始 4 项：站点名称（一日食光）、首页标语（今天吃什么？）、前台显示热量（true）、图片大小上限（10 MB）；全部在后台「系统设置」可改，前台通过公开接口 `GET /api/settings` 读取（启动、切换路由、切回标签页时重新拉取）。

---

## 4. 审核通过的事务流程

前台提交：

1. 用户填写食谱（基础信息 + 分类/口味/类型/食材/场景 + 所需食材 + 烹饪步骤（可自定义多少步）+ 小贴士），点击提交。
2. 后端插入 `recipe_submission`：`status='pending'`，字典名称写进 `*_json` 快照；允许引用 `pending` 的自定义字典项（`rejected` / `disabled` 会被拦截）。管理员审核通过食谱前，需先到「字典管理」把这些 `pending` 选项审核为 `approved`，否则通过接口会返回 400 提示。
3. 后台列表查询 `recipe_submission`，按 `status` / 关键词筛选。

审核通过（后端在一个事务里执行）：

```sql
START TRANSACTION;

-- 1) 锁定提交记录，避免重复审核
SELECT * FROM recipe_submission WHERE id = ? AND status = 'pending' FOR UPDATE;

-- 2) 做校验：字典项状态、分类/类型/口味是否存在且 approved、菜名是否重复等

-- 3) 生成 dish（source_submission_id 回填）
INSERT INTO dish (name, emoji, image_url, flavor_id, type_id, difficulty, spicy, price, kcal, minutes, time_text, badge, is_on_shelf, source_submission_id)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?);

-- 4) 按 JSON 快照拆分写关系表与教程子表
INSERT INTO dish_category (dish_id, dict_item_id) VALUES ...;
INSERT INTO dish_ingredient (dish_id, dict_item_id) VALUES ...;
INSERT INTO dish_scene (dish_id, dict_item_id) VALUES ...;
INSERT INTO dish_material (dish_id, name, amount, sort_no) VALUES ...;
INSERT INTO dish_step (dish_id, step_no, content) VALUES ...;
INSERT INTO dish_tip (dish_id, sort_no, content) VALUES ...;
-- tag 需 get-or-create 后写入 dish_tag

-- 5) 回写提交状态
UPDATE recipe_submission
SET status = 'approved', approved_dish_id = ?, reviewed_by_admin_id = ?, reviewed_at = NOW(), reject_reason = NULL
WHERE id = ?;

COMMIT;
```

驳回：

```sql
UPDATE recipe_submission
SET status = 'rejected', reject_reason = ?, reviewed_by_admin_id = ?, reviewed_at = NOW()
WHERE id = ? AND status = 'pending';
```

用户修改被驳回的食谱后重新提交：状态回到 `pending`，清空 `reject_reason`、`reviewed_at`、`reviewed_by_admin_id`、`approved_dish_id`，并把新的内容写进快照。

> 字典项被 `dish`/关系表引用时，`ON DELETE RESTRICT` 会阻止物理删除；后台「停用/启用」只改 `status`，不影响已有关联。前台只展示 `approved` 的字典项；`dish` 已关联的停用项仍可正常展示（数据回溯友好）。

---

## 5. MySQL 5.7 兼容与导入注意事项

- 全部表使用 `utf8mb4` + `utf8mb4_general_ci`，不使用 MySQL 8.0 专属的 `utf8mb4_0900_ai_ci`、CTE、窗口函数。
- JSON 列**不设置默认值**（MySQL 5.7 不允许），所有写入都显式提供 JSON 值。
- `food_dictionary.sql` 脚本不含 `CREATE DATABASE` / `USE`：需先在连接下创建并选中/打开 `food_dictionary` 库（`utf8mb4` / `utf8mb4_general_ci`）再运行；`food_dictionary_init.sql` 已包含建库与切库语句，可直接对整个连接运行。文件开头已 `SET FOREIGN_KEY_CHECKS = 0`，`dish ↔ recipe_submission` 的环形外键不会阻塞建表。
- 脚本可重复执行：会 `DROP TABLE IF EXISTS` 再重建并覆盖现有数据，**只适合空库/开发库**；生产或已有数据的库不要直接跑。

### Navicat（端口 3306）导入步骤

1. 打开 phpStudy，确认 MySQL 5.7 正在运行（端口 3306），Navicat 里 `localhost_3306` 连接正常。
2. 一键导入：右键连接 →「运行 SQL 文件…」→ 选择 `backend/sql/food_dictionary_init.sql`（或项目根目录的 `food_dictionary_init.sql`），字符集选 `utf8mb4`（或自动识别），点击「开始」；脚本会自动建库 `food_dictionary` 并创建全部表与数据。
   若使用未改写的原始导出 `backend/sql/food_dictionary.sql`，则需先在连接下创建 `food_dictionary` 库（字符集 `utf8mb4`、排序规则 `utf8mb4_general_ci`），右键该库 →「运行 SQL 文件…」再选择它。
4. 完成后右键连接 →「刷新」，`food_dictionary` 下应有 17 张表：
   `admin_user`、`app_user`、`dictionary_item`、`tag`、`dish`、`dish_category`、`dish_ingredient`、`dish_scene`、`dish_tag`、`dish_material`、`dish_step`、`dish_tip`、`recipe_submission`、`user_like`、`user_favorite`、`user_browse_history`、`sys_setting`。
5. 抽查（`food_dictionary_init.sql` 初始数据的行数）：
   - `admin_user` 1 行、`app_user` 2 行、`dictionary_item` 40 行、`tag` 21 行；
   - `dish` 18 行（全部上架）、`dish_material` 89 行、`dish_step` 85 行、`dish_tip` 35 行；
   - `recipe_submission` 0 行；`sys_setting` 4 行（siteName / slogan / showKcal / uploadLimit）。

### 以后 Node 后端连接配置示例（Express + mysql2）

```js
const mysql = require('mysql2/promise')

const pool = mysql.createPool({
  host: '127.0.0.1',
  port: 3306,                 // 你的 phpStudy MySQL 端口是 3306
  user: 'root',
  password: '<phpStudy 里的 root 密码>',
  database: 'food_dictionary',
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10
})
```

密码存储使用 bcrypt（`bcryptjs`），SQL 里的 `$2b$10$...` 哈希可直接被 `bcrypt.compare('123456', hash)` 验证通过。

---

## 6. 初始数据统计（`food_dictionary_init.sql`）

| 表 | 行数 | 备注 |
| --- | --- | --- |
| `admin_user` | 1 | 仅 admin（密码 123456，超级管理员） |
| `app_user` | 2 | admin、cooper（密码均为 123456） |
| `dictionary_item` | 40 | 分类 6、口味 8（含 1 驳回 1 停用）、菜品类型 7、主要食材 11、适用场景 8 |
| `tag` | 21 | 来自初始菜品（含少量测试标签） |
| `dish` | 18 | 原 16 道演示菜 + 番茄肥牛卷 + 可可燕麦曲奇（无黄油版）；全部上架 |
| `dish_category` / `dish_ingredient` / `dish_scene` | 27 / 40 / 46 | 菜品与字典关系 |
| `dish_tag` | 36 | 菜品标签关系 |
| `dish_material` / `dish_step` / `dish_tip` | 89 / 85 / 35 | 烹饪教学 |
| `recipe_submission` | 0 | 初始无投稿 |
| `user_like` / `user_favorite` / `user_browse_history` | 1 / 1 / 6 | 均为前台用户 `cooper` 的演示数据 |
| `sys_setting` | 4 | siteName=一日食光 / slogan=今天吃什么？ / showKcal=true / uploadLimit=10 |

> 备注：以上均为 `sql/food_dictionary_init.sql` 初始数据；运行期前台提交食谱、审核通过生成菜品、后台增删改菜品、字典审核、用户互动等都会实时写入这些表（重新执行脚本会恢复为上述初始状态）。
