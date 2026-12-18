/* ===================================================================
   管理后台 · 模拟数据（静态）
   现在所有页面都从这里取数据，不连数据库。
   以后接入后端时：把这些数组换成 axios 请求接口的返回值即可，
   页面结构（表格列、表单项）都不用动。
   字段对应关系：
   分类表 categories  -> 未来 t_category
   菜品表 dishes      -> 未来 t_dish（字段和前台首页保持一致，另加 status 上架状态）
   管理员 users       -> 未来 t_admin
   系统设置 settings  -> 未来 t_setting
   =================================================================== */

/* -------------------- 1. 分类（6 个） -------------------- */
export const categories = [
    { id: 1, name: '减脂', sort: 1, desc: '低脂高蛋白，健身人群优先' },
    { id: 2, name: '清淡', sort: 2, desc: '少油少盐，口味清淡' },
    { id: 3, name: '快手早餐', sort: 3, desc: '10 分钟就能搞定' },
    { id: 4, name: '香辣', sort: 4, desc: '重口下饭' },
    { id: 5, name: '汤品', sort: 5, desc: '暖胃、适合秋冬' },
    { id: 6, name: '甜品', sort: 6, desc: '下午茶与饭后甜点' }
]

/* -------------------- 2. 菜品（16 道，和前台数据一致） --------------------
   多了一个 status 字段：true 上架 / false 下架，供后台管理使用
   ---------------------------------------------------------------- */
export const dishes = [
    { id: 1, name: '香煎鸡胸杂粮碗', cats: ['减脂'], tags: ['减脂', '高蛋白'], badge: '10分钟', kcal: 380, time: '约30分钟', emoji: '🍗', image: '', status: true },
    { id: 2, name: '番茄鸡蛋面', cats: ['减脂', '快手早餐'], tags: ['减脂', '高蛋白'], badge: '早餐', kcal: 380, time: '约30分钟', emoji: '🍜', image: '', status: true },
    { id: 3, name: '冬瓜虾仁汤', cats: ['减脂', '汤品'], tags: ['减脂', '高蛋白'], badge: '早餐', kcal: 86, time: '约20分钟', emoji: '🍤', image: '', status: true },
    { id: 4, name: '紫薯燕麦粥', cats: ['减脂', '快手早餐'], tags: ['减脂', '高纤维'], badge: '早餐', kcal: 230, time: '约20分钟', emoji: '🍠', image: '', status: true },
    { id: 5, name: '清蒸鲈鱼', cats: ['清淡'], tags: ['高蛋白', '低脂'], badge: '晚餐', kcal: 210, time: '约25分钟', emoji: '🐟', image: '', status: true },
    { id: 6, name: '玉米排骨汤', cats: ['清淡', '汤品'], tags: ['暖胃', '家常'], badge: '60分钟', kcal: 320, time: '约60分钟', emoji: '🌽', image: '', status: true },
    { id: 7, name: '蒜蓉西兰花', cats: ['清淡', '快手早餐'], tags: ['减脂', '低卡'], badge: '15分钟', kcal: 120, time: '约15分钟', emoji: '🥦', image: '', status: true },
    { id: 8, name: '番茄牛腩汤', cats: ['清淡', '汤品'], tags: ['高蛋白', '浓香'], badge: '90分钟', kcal: 410, time: '约90分钟', emoji: '🍲', image: '', status: false },
    { id: 9, name: '桂花酒酿圆子', cats: ['汤品', '甜品'], tags: ['暖甜', '秋冬'], badge: '甜品', kcal: 220, time: '约25分钟', emoji: '🍡', image: '', status: true },
    { id: 10, name: '麻辣香锅', cats: ['香辣'], tags: ['重口', '下饭'], badge: '25分钟', kcal: 660, time: '约25分钟', emoji: '🌶️', image: '', status: true },
    { id: 11, name: '酸辣土豆丝', cats: ['香辣', '快手早餐'], tags: ['爽脆', '下饭'], badge: '10分钟', kcal: 180, time: '约10分钟', emoji: '🥔', image: '', status: true },
    { id: 12, name: '小炒黄牛肉', cats: ['香辣'], tags: ['高蛋白', '下饭'], badge: '20分钟', kcal: 520, time: '约20分钟', emoji: '🥩', image: '', status: true },
    { id: 13, name: '麻婆豆腐', cats: ['香辣'], tags: ['麻香', '下饭'], badge: '15分钟', kcal: 320, time: '约15分钟', emoji: '🍛', image: '', status: false },
    { id: 14, name: '红豆双皮奶', cats: ['甜品'], tags: ['奶香', '微甜'], badge: '甜品', kcal: 260, time: '约40分钟', emoji: '🍮', image: '', status: true },
    { id: 15, name: '抹茶红豆卷', cats: ['甜品'], tags: ['抹茶', '甜品'], badge: '甜品', kcal: 300, time: '约50分钟', emoji: '🍥', image: '', status: true },
    { id: 16, name: '焦糖布丁', cats: ['甜品'], tags: ['奶香', '微甜'], badge: '甜品', kcal: 240, time: '约35分钟', emoji: '🍮', image: '', status: true }
]

/* -------------------- 3. 后台账号（3 个） -------------------- */
export const users = [
    { id: 1, username: 'admin', name: '董重阳', role: '超级管理员', status: true, lastLogin: '2026-12-14 20:10:32' },
    { id: 2, username: 'editor', name: '运营小张', role: '内容运营', status: true, lastLogin: '2026-12-12 09:24:10' },
    { id: 3, username: 'guest', name: '访客', role: '只读访客', status: false, lastLogin: '—' }
]

/* -------------------- 4. 系统设置（10 项） -------------------- */
export const settingList = [
    { key: 'siteName', label: '站点名称', value: '一日食光', type: 'input' },
    { key: 'slogan', label: '首页标语', value: '今天吃什么？', type: 'input' },
    { key: 'version', label: '版本号', value: 'v1.0.0', type: 'input' },
    { key: 'theme', label: '后台主题', value: '暗色终端', type: 'select', options: ['暗色终端', '午夜蓝', '工业灰'] },
    { key: 'pageSize', label: '每页条数', value: 8, type: 'number' },
    { key: 'showKcal', label: '前台显示热量', value: true, type: 'switch' },
    { key: 'recommend', label: '开启每日推荐', value: true, type: 'switch' },
    { key: 'autoSave', label: '自动保存草稿', value: false, type: 'switch' },
    { key: 'uploadLimit', label: '图片大小上限(MB)', value: 5, type: 'number' },
    { key: 'watermark', label: '水印文字', value: 'FOOD_DB', type: 'input' }
]
