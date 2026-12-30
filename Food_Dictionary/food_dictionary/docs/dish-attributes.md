# 菜品属性清单（供数据库表设计参考）

> 数据结构：现在菜品不再来自静态的 `public/api/dishes.json`，而是后端接口 `/api/dishes`（MySQL `dish` + 子表）；下面的字段是接口返回的菜品对象字段。
> 这份文档是“智能推荐”做完后整理的，后续设计数据库表时按这里的字段来建表即可。

## 一、一道菜目前拥有的全部属性

| 字段 | 类型 | 含义 | 示例 | 用途 |
| --- | --- | --- | --- | --- |
| `name` | string | 菜名（唯一） | `香煎鸡胸杂粮碗` | 展示、忌口「不吃某道菜」、卡片标题 |
| `emoji` | string | 没有图片时显示的图标**关键字**（数据里存 emoji 字符串，界面由 `EmojiIcon.vue` 映射成 `public/icons/emoji/<码点>.svg` 本地 SVG 显示，不依赖系统 emoji 字体；未知值回退 `1f37d.svg` 餐具盘，建库时这一列是短字符串即可） | `🍗` | 卡片/教学弹窗占位图、上传页与后台图标选择器 |
| `image` | string | 菜品图片相对路径（本地选图压缩成 webp 后通过上传接口保存到 `/uploads/...`，可为空；为空时使用 `emoji` 字段的本地 SVG 图标） | `''` | 有图时显示图片 |
| `cats` | string[] | 首页的分类标签（动态字典：分类） | `['减脂', '快手早餐']` | 首页分类分段器（种子：减脂/清淡/快手早餐/香辣/汤品/甜品） |
| `tags` | string[] | 卖点小标签 | `['减脂', '高蛋白']` | 卡片上的标签（红/绿/黄配色） |
| `badge` | string | 角标（耗时/餐次等） | `10分钟`、`早餐` | 卡片右上角角标 |
| `kcal` | number | 热量（千卡/份） | `380` | 卡片“热量 xxx kcal”、推荐结果合计热量 |
| `time` | string | 耗时的展示文案 | `约30分钟` | 卡片展示 |
| `minutes` | number | 耗时（分钟，数字） | `30` | 全部餐食按耗时排序、推荐的“最长时长”限制 |
| `flavor` | string | 口味（单选维度） | `清淡` / `咸鲜` / `酸甜` / `香辣` / `甜香` | 全部餐食口味筛选、推荐口味偏好加权 |
| `ingredients` | string[] | 主要食材大类（多选维度，动态字典；选项带是否海鲜标记） | `['鸡肉', '主食', '蔬菜']` | 全部餐食食材筛选、忌口“不吃某食材/不要海鲜” |
| `scenes` | string[] | 适合的场景（多选维度） | `['早餐', '减脂']` | 全部餐食场景筛选、教学弹窗展示 |
| `difficulty` | string | 制作难度 | `简单` / `中等` / `困难` | 全部餐食难度筛选、教学弹窗展示 |
| `type` | string | 菜品类型（**推荐搭配用**，动态字典；字典项带推荐角色 `slot`） | `主食`(staple) / `荤菜`(meat) / `素菜`(veg) / `汤品`(soup) / `甜品`(dessert) / `其他`(other) | 三菜一汤=1 汤 + 3 菜（荤/素/主食）；外卖=1 主食 + 1 荤/素/其他；按角色而非类型名判断 |
| `spicy` | number | 辣度（0=不辣，1=微辣，2=中辣，3=重辣） | `麻辣香锅`=3，`酸辣土豆丝`=2 | 忌口“不要辣” |
| `price` | number | 参考价格（元/份） | `28` | 预算限制与结果总价 |
| `materials` | string[] | 所需食材及用量 | `['冬瓜 300g', '虾仁 100g']` | 烹饪教学弹窗“所需食材” |
| `steps` | string[] | 烹饪步骤（按顺序） | `['冬瓜去皮去瓤…', …]` | 烹饪教学弹窗“烹饪步骤” |
| `tips` | string[] | 小贴士 | `['虾仁久煮会老…']` | 烹饪教学弹窗“小贴士” |

### 各属性的候选值（枚举 / 动态字典）

- 以下「分类、口味、菜品类型、主要食材、适用场景」**不再是写死的枚举**，而是存在动态字典里（种子见 `src/data/dictionary.js`，运行期可在上传页「＋ 自定义」新增，新增项先为 `pending` 待审核，后台审核通过为 `approved` 后才在前台筛选/推荐中生效）：
  - `flavor`（口味）：清淡、咸鲜、酸甜、香辣、甜香（可扩展，如自定义「麻辣」）
  - `ingredients`（主要食材）：鸡肉、畜肉、水产、蛋类、奶制品、豆类、蔬菜、菌菇、主食、薯类（可扩展；每项带 `seafood` 海鲜标记，如「水产」= true，也可手动标记/按名称含虾蟹鱼贝等关键词判断）
  - `scenes`（适用场景）：早餐、午餐、晚餐、夜宵、下午茶、下饭、减脂、宴客（可扩展）
  - `type`（菜品类型）：主食(staple)、荤菜(meat)、素菜(veg)、汤品(soup)、甜品(dessert)（可扩展；新增时必须选推荐角色 `slot`，可选 主食/荤菜/素菜/汤品/甜品/其他）
  - `cats`（首页分类）：减脂、清淡、快手早餐、香辣、汤品、甜品（可扩展）
- 固定枚举：
  - `difficulty`：简单、中等、困难
  - `spicy`：0 / 1 / 2 / 3

### 动态字典项的结构（建议对应字典表）

```js
{
  id,            // 字典项唯一 id（种子如 categories-1，用户新增如 user-flavors-xxx）
  name,          // 选项名称（唯一维度内唯一）
  status,        // 'approved' | 'pending' | 'disabled' | 'rejected'
  sort,          // 排序
  desc,          // 说明
  slot,          // 菜品类型专属：staple / meat / veg / soup / dessert / other
  seafood,       // 主要食材专属：是否海鲜
  createdBy,     // 提交人（种子为“系统”，前台用户为用户名）
  createdAt,
  rejectReason,  // 驳回原因
  reviewedAt, reviewedBy
}
```

> 前台目前存在 localStorage `fd_dictionary_v1`（按 `categories / flavors / dishTypes / ingredients / scenes` 分组），首次自动合并种子；后台 `manner-system` 的「字典管理」页面（`MyDictionary.vue`）目前用 `mock/data.js` 的 `dictionary` 独立演示审核流程，尚未与前台真正互联。

## 二、初始 16 道菜的关键属性速查

| 菜名 | 类型 type | 口味 flavor | 辣度 spicy | 价格 price | 耗时 minutes | 热量 kcal |
| --- | --- | --- | --- | --- | --- | --- |
| 香煎鸡胸杂粮碗 | 主食 | 咸鲜 | 0 | 28 | 30 | 380 |
| 番茄鸡蛋面 | 主食 | 酸甜 | 0 | 18 | 30 | 380 |
| 冬瓜虾仁汤 | 汤品 | 清淡 | 0 | 22 | 20 | 86 |
| 紫薯燕麦粥 | 主食 | 甜香 | 0 | 12 | 20 | 230 |
| 清蒸鲈鱼 | 荤菜 | 清淡 | 0 | 48 | 25 | 210 |
| 玉米排骨汤 | 汤品 | 清淡 | 0 | 38 | 60 | 320 |
| 蒜蓉西兰花 | 素菜 | 清淡 | 0 | 16 | 15 | 120 |
| 番茄牛腩汤 | 汤品 | 酸甜 | 0 | 46 | 90 | 410 |
| 桂花酒酿圆子 | 甜品 | 甜香 | 0 | 14 | 25 | 220 |
| 麻辣香锅 | 荤菜 | 香辣 | 3 | 42 | 25 | 660 |
| 酸辣土豆丝 | 素菜 | 香辣 | 2 | 14 | 10 | 180 |
| 小炒黄牛肉 | 荤菜 | 香辣 | 2 | 45 | 20 | 520 |
| 麻婆豆腐 | 荤菜 | 香辣 | 2 | 20 | 15 | 320 |
| 红豆双皮奶 | 甜品 | 甜香 | 0 | 16 | 40 | 260 |
| 抹茶红豆卷 | 甜品 | 甜香 | 0 | 22 | 50 | 300 |
| 焦糖布丁 | 甜品 | 甜香 | 0 | 18 | 35 | 240 |

> 说明：`spicy` 目前只有 4 道辣菜；`ingredients` 含 `水产` 的菜 = 冬瓜虾仁汤、清蒸鲈鱼；「不要海鲜」现在按主要食材中带海鲜标记的项（水产，或自定义了 seafood 的项）以及所需食材/菜名里出现海鲜关键词（虾/蟹/鱼/贝/海鲜/海参/鱿鱼/章鱼 等）来判断；含 `畜肉` 的菜 = 玉米排骨汤、番茄牛腩汤、麻辣香锅、小炒黄牛肉、麻婆豆腐（“不吃畜肉”按这个判断）。

## 三、智能推荐的抽菜规则（写库时也许用得到）

- 模式（按菜品类型的推荐角色 `slot` 判断，字典里新增的类型只要选好角色即可参与）：
  - **三菜一汤**：1 道汤（`slot='soup'`）+ 3 道菜（`slot` ∈ 主食/荤菜/素菜，且不是汤/甜品）；尽量包含至少一荤一素（池子里没有对应角色时不再强求）。
  - **外卖**：1 道主食（`slot='staple'`）+ 1 道配菜（`slot` ∈ 荤菜/素菜/其他），按人份计算。
- 忌口：
  - 不要辣 → 排除 `spicy > 0`
  - 不要海鲜 → 排除主要食材带海鲜标记（`seafood=true`）的菜，以及所需食材/菜名包含海鲜关键词的菜
  - 不吃某食材 → 排除 `ingredients` 含所选食材的菜（多选，任一命中即排除）
  - 不吃某道菜 → 排除指定 `name`
- 限制：
  - 人数：1~10；外卖整单总价 = (主食价 + 配菜价) × 人数；三菜一汤整单总价 = 各菜价之和，人均 = 总价 ÷ 人数
  - 整单预算（元，可选）：总价 ≤ 预算
  - 最长时长（分钟，可选）：每道菜的 `minutes` ≤ 限制
- 口味偏好（可多选）：加权随机——符合所选口味的菜权重 4，其余权重 1（只影响概率，不强制）。

## 四、数据库表（已实现）

完整表结构、字段说明、索引与关系见 `../../backend/docs/database-design.md` 与 `../../backend/sql/food_dictionary.sql`，这里只列与菜品属性相关的核心表：

- `dish`（菜品表）：上面第一张表的标量字段（name/emoji/image/badge/kcal/time/minutes/flavor/type/spicy/price 等）+ 菜品图片存相对路径 `/uploads/...`；分类/口味/类型/食材/场景用字典表引用，教材/步骤/贴士拆到下列子表。
- 字典表 `dictionary_item`（维度 dim: categories / flavors / dish_types / ingredients / scenes、name、status: approved / pending / disabled / rejected、sort、description、slot（类型专属推荐角色）、is_seafood（食材专属）、created_via、created_by_user_id、created_at、reviewed_by_admin_id、reviewed_at、reject_reason，唯一索引 `(dim, name)`）——五个可扩展维度统一放这一张表，后台「字典管理」页面直接对应增删改查与审核；前台只展示 approved 选项，用户新增为 pending。
- 字典引用关联表：`dish_category`（菜-首页分类）、`dish_tag`（菜-卖点标签）、`dish_ingredient`（菜-主要食材）、`dish_scene`（菜-适用场景）；推荐时按字典的 `slot` / `is_seafood` 判断。
- 有序内容子表：`dish_material`（所需食材，带 sort_no）、`dish_step`（烹饪步骤，带 step_no）、`dish_tip`（小贴士，带 sort_no）。
- `recipe_submission`（食谱投稿/审核）：保存用户上传的食谱字段（name/emoji/image/flavor/type/difficulty/spicy/price/kcal/minutes/badge/materials/steps/tips 等，以及分类/食材/场景/标签的 JSON 或子表关联）、提交人、状态 pending/approved/rejected/reject_reason/reviewed_by/reviewed_at、approved_dish_id；管理员在后台通过后写入 `dish` 及关联子表。

## 五、个人中心与互动表（已实现）

- `app_user`（前台用户账号）：主键 `id`、`username`（唯一，登录账号，2~16 位中文/字母/数字/下划线，注册时用户填写）、`password_hash`（bcrypt）、`nickname`（昵称，1~12 字，注册时用户单独填写）、`avatar_type`（emoji / image）、`avatar_value`（emoji 字符或图片 URL）、`security_question`、`security_answer_hash`、`status`（启用/禁用）、`created_at`、`updated_at`；修改用户名时按 `id` 关联，昵称/点赞等无需迁移。
- `user_like`（点赞）：`user_id`、`dish_id`、`created_at`，`(user_id, dish_id)` 唯一；查询按时间倒序。
- `user_favorite`（收藏）：同 `user_like` 结构，`(user_id, dish_id)` 唯一。
- `user_browse_history`（浏览记录）：`user_id`、`dish_id`、`viewed_at`；**每个用户最多保留最近 10 条**，同一道菜重复浏览时更新 `viewed_at` 并置顶；查询按 `viewed_at DESC LIMIT 10`。

> 前台现在通过 Axios 调用后端接口读写以上数据（登录 token 仍缓存在浏览器 localStorage，属于正常登录态实现）；不再使用 localStorage 存账号、资料、互动或字典数据；字典也不再使用 localStorage `fd_dictionary_v1`，改为后端 `dictionary_item` 表 + 审核。
