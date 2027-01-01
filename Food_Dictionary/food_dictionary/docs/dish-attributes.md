# 菜品属性说明（dish-attributes）

前台现在直接从后端 `/api/dishes` 读取菜品数据（由 MySQL 的 `dish` 及各子表组装），不再使用 localStorage 静态数据。

## 一、菜品对象字段（接口返回）

| 字段 | 类型 | 说明 | 示例 |
| --- | --- | --- | --- |
| `id` | number | 菜品编号 | `1` |
| `name` | string | 菜品名称（唯一） | `香煎鸡胸杂粮碗` |
| `icon` | string | 本地 SVG 兜底图标地址（无菜品图片时显示） | `/icons/1f357.svg` |
| `imageUrl` | string | 菜品图片地址，对应数据库 `dish.image_url`；为空时前端回退为 `icon` | `/uploads/202612/1798644055628-e5483e62d7a1.webp` |
| `flavorId` | number | 口味字典编号 | `8` |
| `flavor` | string | 口味名称 | `清淡` |
| `scenes` | string[] | 适用场景（可多个） | `["午餐","减脂"]` |
| `kcal` | number | 热量（千卡） | `380` |
| `minutes` | number | 耗时（分钟） | `30` |
| `time` | string | 展示用耗时文案（由 minutes 派生） | `约30分钟` |
| `isOnShelf` | boolean | 是否上架 | `true` |
| `status` | string | `on` / `off` | `on` |
| `sourceSubmissionId` | number \| null | 审核通过后生成的来源投稿编号 | `null` |
| `materialItems` | `{name,amount}[]` | 所需食材列表 | `[{"name":"鸡胸肉","amount":"150g"}]` |
| `materials` | string[] | 食材展示文案（`name + amount`） | `["鸡胸肉 150g"]` |
| `steps` | string[] | 烹饪步骤（按 step_no 排序） | `["鸡胸肉切片…"]` |
| `tips` | string[] | 小贴士 | `["鸡胸肉不要煎太久…"]` |
| `createdAt` / `updatedAt` | string | 创建/更新时间 | `2026-12-14 20:00:00` |

## 二、后台新增/编辑提交的字段（dishPayload）

```json
{
  "name": "番茄炒蛋",
  "icon": "/icons/1f373.svg",
  "imageUrl": "/uploads/202612/xxx.webp",
  "kcal": 200,
  "minutes": 15,
  "flavor": "清淡",
  "scenes": ["午餐", "下饭"],
  "materialItems": [{ "name": "番茄", "amount": "2 个" }],
  "steps": ["番茄切块", "鸡蛋炒散后混合翻炒"],
  "tips": ["少油少盐更健康"],
  "isOnShelf": true
}
```

后端经过校验后把 `flavor` 解析为 `flavor_id`，场景解析为 `dictionary_item.id` 并写入 `dish_scene`，食材/步骤/小贴士分别写入 `dish_material`、`dish_step`、`dish_tip`；`imageUrl`（可空，通常来自上传接口返回的 `/uploads/...` 地址）写入 `dish.image_url`，仅接受 `/uploads/` 开头的路径或 http(s) 完整链接。

## 三、前台食谱投稿字段

`UploadRecipe.vue` 只收集：名称、图标、菜品图片（选填，调用 `/api/upload/image` 上传后得到 URL）、口味、适用场景、热量、耗时、所需食材、烹饪步骤、小贴士。提交后进入 `recipe_submission` 表（`image_url` 同时保存图片地址），状态为 `pending`；后台审核通过后生成正式菜品（图片地址一并带入）并出现在前台。

## 四、已移除的旧字段

旧版中的 `cats`（分类）、`type`（菜品类型）、`difficulty`、`spicy`、`price`、`tags`、`ingredients`（主要食材）、`badge`、`emoji`（emoji 文本）等字段已移除，接口不再返回，前端也不展示；图片不再做压缩/格式转换，保留普通原图上传（jpg / png / webp，≤5MB），菜品图片地址 `dish.image_url` / `imageUrl` 用于显示。

## 五、数据库对应关系

| 接口数据 | 数据库列 |
| --- | --- |
| name / icon / image_url / kcal / minutes / flavor_id / is_on_shelf | `dish` |
| scenes | `dish_scene` + `dictionary_item` |
| materialItems | `dish_material` |
| steps | `dish_step.step_no / content` |
| tips | `dish_tip.tip_no / content` |
| time | 由 `minutes` 生成 |

仅口味属于「字典项 + 菜品外键」单选，场景属于「字典项 + dish_scene」多选；二者是当前唯一保留的字典维度。
