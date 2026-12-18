/* ===================================================================
   管理后台 · 旧静态数据 / 维度常量
   说明：所有路由到页面（登录/概览/菜品/食谱审核/字典管理/管理员/前台用户/系统设置）
   已经改为通过 Axios 调用 Express + MySQL 后端；本文件现在只剩两部分作用：
   1) 导出 DICTIONARY_DIMENSIONS / SLOT_OPTIONS / SLOT_LABEL 等字典维度常量（MyDictionary.vue 仍引用）；
   2) 保留旧的静态示例数组供未挂路由的旧页面 MyCategories.vue 使用（该页已由“字典管理”替代）。
   =================================================================== */

/* -------------------- 0. 动态字典（5 个维度） --------------------
   分类 / 口味 / 菜品类型 / 主要食材 / 适用场景 都改成可自由扩展的字典：
   - status: pending 待审核 / approved 已通过 / rejected 已驳回 / disabled 已停用
   - 前台用户「＋ 自定义」新增的选项先进入 pending，管理员在这里通过后才对外生效
   - dishTypes 带 slot（推荐角色）：智能推荐按角色搭配，不再按名称写死
   - ingredients 带 seafood（是否海鲜）：智能推荐的「不要海鲜」忌口用它判断
   - 实际数据存数据库 dictionary_item 表，通过 /api/admin/dictionaries 接口读写
   ---------------------------------------------------------------- */
export const DICTIONARY_DIMENSIONS = [
    { key: 'categories', label: '分类', desc: '首页 / 全部餐食里的分类标签（可多选）', prefix: 'cat' },
    { key: 'flavors', label: '口味', desc: '口味偏好与筛选（单选）', prefix: 'flavor' },
    { key: 'dishTypes', label: '菜品类型', desc: '智能推荐搭配用的类型（单选，带推荐角色）', prefix: 'type' },
    { key: 'ingredients', label: '主要食材', desc: '全部餐食按食材筛选、智能推荐忌口（可多选）', prefix: 'ing' },
    { key: 'scenes', label: '适用场景', desc: '早餐 / 下饭 / 宴客等场景标签（可多选）', prefix: 'scene' }
]

export const SLOT_OPTIONS = [
    { value: 'staple', label: '主食', desc: '米饭、面、粥等主食；外卖必需' },
    { value: 'meat', label: '荤菜', desc: '三菜一汤里尽量包含一道' },
    { value: 'veg', label: '素菜', desc: '三菜一汤里尽量包含一道；外卖可当配菜' },
    { value: 'soup', label: '汤品', desc: '三菜一汤里的那一道汤' },
    { value: 'dessert', label: '甜品', desc: '饭后甜点 / 下午茶' },
    { value: 'other', label: '其他', desc: '其他菜（可当三菜一汤的菜 / 外卖配菜）' }
]

export const SLOT_LABEL = Object.fromEntries(SLOT_OPTIONS.map((s) => [s.value, s.label]))

const dictSeedBase = (dim, list) =>
    list.map((item, index) => ({
        id: `${dim}-${index + 1}`,
        name: item.name,
        status: 'approved',
        sort: index + 1,
        desc: item.desc || '',
        ...(item.slot ? { slot: item.slot } : {}),
        ...(dim === 'ingredients' ? { seafood: item.seafood ?? false } : {}),
        createdBy: '系统',
        createdAt: '2026-12-14 20:00'
    }))

const dictionarySeed = {
    categories: dictSeedBase('categories', [
        { name: '减脂', desc: '低脂高蛋白，健身人群优先' },
        { name: '清淡', desc: '少油少盐，口味清淡' },
        { name: '快手早餐', desc: '10 分钟就能搞定' },
        { name: '香辣', desc: '重口下饭' },
        { name: '汤品', desc: '暖胃、适合秋冬' },
        { name: '甜品', desc: '下午茶与饭后甜点' }
    ]),
    flavors: dictSeedBase('flavors', [
        { name: '清淡', desc: '少油少盐，突出食材本味' },
        { name: '咸鲜', desc: '咸香鲜美，家常主流口味' },
        { name: '酸甜', desc: '酸甜开胃' },
        { name: '香辣', desc: '香辣过瘾，下饭首选' },
        { name: '甜香', desc: '香甜软糯' }
    ]),
    dishTypes: dictSeedBase('dishTypes', [
        { name: '主食', slot: 'staple', desc: '米饭、面、粥等' },
        { name: '荤菜', slot: 'meat', desc: '以肉、蛋、水产为主的菜' },
        { name: '素菜', slot: 'veg', desc: '以蔬菜、豆制品为主的菜' },
        { name: '汤品', slot: 'soup', desc: '各种汤羹' },
        { name: '甜品', slot: 'dessert', desc: '甜点 / 饮品' }
    ]),
    ingredients: dictSeedBase('ingredients', [
        { name: '鸡肉' }, { name: '畜肉' }, { name: '水产', seafood: true },
        { name: '蛋类' }, { name: '奶制品' }, { name: '豆类' },
        { name: '蔬菜' }, { name: '菌菇' }, { name: '主食' }, { name: '薯类' }
    ]),
    scenes: dictSeedBase('scenes', [
        { name: '早餐' }, { name: '午餐' }, { name: '晚餐' }, { name: '夜宵' },
        { name: '下午茶' }, { name: '下饭' }, { name: '减脂' }, { name: '宴客' }
    ])
}

/* 演示数据：加几条不同状态的选项，方便看到审核 / 停用 / 驳回几种界面 */
const dictionaryExtra = {
    categories: [
        {
            id: 'cat-7', name: '一人食', status: 'pending', sort: 7,
            desc: '一人份量的快手套餐', createdBy: '前台用户', createdAt: '2026-12-18 19:05'
        }
    ],
    flavors: [
        {
            id: 'flavor-6', name: '麻辣', status: 'pending', sort: 6,
            desc: '花椒和辣椒激发的麻香味', createdBy: '前台用户', createdAt: '2026-12-18 19:06'
        },
        {
            id: 'flavor-7', name: '酸辣', status: 'rejected', sort: 7,
            desc: '又酸又辣', createdBy: '前台用户', createdAt: '2026-12-17 10:20',
            rejectReason: '和「酸甜」「香辣」有重叠，等有对应菜品后再开放', reviewedAt: '2026-12-17 11:00', reviewedBy: 'admin'
        },
        {
            id: 'flavor-8', name: '蒜香', status: 'disabled', sort: 8,
            desc: '此前上线过，暂时停用', createdBy: '系统', createdAt: '2026-12-10 09:00',
            reviewedAt: '2026-12-16 15:00', reviewedBy: 'admin'
        }
    ],
    dishTypes: [
        {
            id: 'type-6', name: '卤味', slot: 'meat', status: 'pending', sort: 6,
            desc: '卤制的荤菜，如卤牛肉、卤鸡腿', createdBy: '前台用户', createdAt: '2026-12-18 19:07'
        }
    ],
    ingredients: [
        {
            id: 'ing-11', name: '海鲜', seafood: true, status: 'pending', sort: 11,
            desc: '鱼、虾、蟹、贝等海产', createdBy: '前台用户', createdAt: '2026-12-18 19:08'
        }
    ],
    scenes: [
        {
            id: 'scene-9', name: '聚会', status: 'pending', sort: 9,
            desc: '朋友聚餐、家庭聚会', createdBy: '前台用户', createdAt: '2026-12-18 19:09'
        }
    ]
}

export const dictionary = Object.fromEntries(
    Object.keys(dictionarySeed).map((dim) => [
        dim,
        [...dictionarySeed[dim], ...(dictionaryExtra[dim] || [])]
    ])
)

/* -------------------- 1. 分类（由字典里「已通过」的分类派生） -------------------- */
export const categories = dictionary.categories
    .filter((item) => item.status === 'approved')
    .sort((a, b) => a.sort - b.sort)
    .map((item) => ({ id: item.id, name: item.name, sort: item.sort, desc: item.desc }))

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

/* -------------------- 3.1 前台注册用户（5 个，和数据库 app_user 种子一致） --------------------
   与后台管理员 users 分开管理：这里只读展示 + 启用/禁用，用户由前台「注册」创建。
   ---------------------------------------------------------------- */
export const appUsers = [
    { id: 1, username: 'foodie01', nickname: '爱做饭的小林', securityQuestion: '你最喜欢的菜是什么？', status: true, createdAt: '2026-12-10 09:00:00' },
    { id: 2, username: 'gaogao', nickname: '高一点', securityQuestion: '你最喜欢的菜是什么？', status: true, createdAt: '2026-12-11 09:00:00' },
    { id: 3, username: 'liuyang', nickname: '刘洋', securityQuestion: '你最喜欢的菜是什么？', status: true, createdAt: '2026-12-12 09:00:00' },
    { id: 4, username: 'mimi', nickname: '咪咪', securityQuestion: '你最喜欢的菜是什么？', status: true, createdAt: '2026-12-13 09:00:00' },
    { id: 5, username: 'zhangsan', nickname: '张三', securityQuestion: '你最喜欢的菜是什么？', status: true, createdAt: '2026-12-14 09:00:00' }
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

/* -------------------- 5. 食谱审核提交（旧静态数据；已改为后端接口） --------------------
   前台「上传食谱」提交的内容会进到这里等后台审核：
   - status: pending 待审核 / approved 已通过 / rejected 已驳回
   - 通过后才会写入菜品库（未来 t_dish）；这里只做内存演示，刷新页面就还原
   - 字段和前台上传表单、菜品表保持一致，方便以后直接入库：
     flavor 口味 / type 类型 / spicy 辣度(0~3) / ingredients 主要食材 / scenes 场景
     difficulty 难度 / materials 所需食材(「名称 用量」) / steps 烹饪步骤 / tips 小贴士
   ---------------------------------------------------------------- */
export const recipeSubmissions = [
    {
        id: 1,
        name: '蒜香柠檬虾',
        emoji: '🍤',
        image: '',
        badge: '25分钟',
        cats: ['清淡', '快手早餐'],
        tags: ['高蛋白', '低脂'],
        flavor: '咸鲜',
        type: '荤菜',
        spicy: 0,
        ingredients: ['水产'],
        scenes: ['晚餐', '下饭', '宴客'],
        difficulty: '简单',
        kcal: 280,
        minutes: 25,
        time: '约25分钟',
        price: 32,
        materials: ['虾仁 300g', '柠檬 1个', '大蒜 4瓣', '小米椒 1根', '橄榄油 10g', '盐、黑胡椒 适量'],
        steps: [
            '虾仁开背去虾线，洗净沥干，用少许盐、黑胡椒和几滴柠檬汁抓匀，腌 10 分钟。',
            '大蒜切末，柠檬切两半（一半挤汁、一半切片），小米椒切圈。',
            '平底锅倒橄榄油，小火爆香蒜末和小米椒，转中火放入虾仁煎至变色。',
            '淋入柠檬汁，放入柠檬片，再煎 1 分钟，加盐调味即可出锅。'
        ],
        tips: [
            '虾仁变红卷曲就熟了，煎太久会变老、发韧。',
            '没有新鲜柠檬可以用 1 勺柠檬汁代替，酸味更柔和。'
        ],
        author: 'foodie01',
        authorName: '爱做饭的小林',
        submittedAt: '2026-12-18 10:20',
        status: 'pending',
        rejectReason: '',
        reviewedAt: '',
        reviewedBy: ''
    },
    {
        id: 2,
        name: '番茄肥牛卷',
        emoji: '🍲',
        image: '',
        badge: '20分钟',
        cats: ['快手早餐', '汤品'],
        tags: ['高蛋白', '下饭'],
        flavor: '酸甜',
        type: '荤菜',
        spicy: 0,
        ingredients: ['畜肉', '蔬菜'],
        scenes: ['午餐', '晚餐', '下饭'],
        difficulty: '简单',
        kcal: 420,
        minutes: 20,
        time: '约20分钟',
        price: 28,
        materials: ['肥牛卷 250g', '番茄 2个', '金针菇 100g', '洋葱 半个', '蒜 2瓣', '生抽 1勺', '番茄酱 1勺', '盐、糖 适量'],
        steps: [
            '番茄去皮切块，洋葱切丝，金针菇去根撕散，蒜切末。',
            '烧一锅水，肥牛卷下锅焯水 10 秒，变色后立刻捞出。',
            '热锅少油，炒香蒜末和洋葱，下番茄块炒出汁，加番茄酱和生抽。',
            '加一碗水煮开，放入金针菇煮 2 分钟，再倒入肥牛卷，加盐和糖调味，煮开即可。'
        ],
        tips: [
            '肥牛焯水时间一定要短，久了下锅炖就柴了。',
            '番茄去皮后口感更细腻：顶部划十字，开水烫 30 秒就行。'
        ],
        author: 'gaogao',
        authorName: '高一点',
        submittedAt: '2026-12-18 11:05',
        status: 'pending',
        rejectReason: '',
        reviewedAt: '',
        reviewedBy: ''
    },
    {
        id: 3,
        name: '照烧鸡腿饭',
        emoji: '🍗',
        image: '',
        badge: '30分钟',
        cats: ['减脂', '快手早餐'],
        tags: ['高蛋白', '下饭'],
        flavor: '咸鲜',
        type: '主食',
        spicy: 0,
        ingredients: ['鸡肉', '主食'],
        scenes: ['早餐', '午餐', '下饭'],
        difficulty: '中等',
        kcal: 560,
        minutes: 30,
        time: '约30分钟',
        price: 26,
        materials: ['去骨鸡腿 2只', '米饭 2碗', '西兰花 100g', '生抽 2勺', '老抽 半勺', '蜂蜜 1勺', '料酒 1勺', '姜 2片', '白芝麻 少许'],
        steps: [
            '鸡腿肉用刀背拍松，皮朝下用厨房纸吸干水分，加料酒和姜片腌 10 分钟。',
            '调照烧汁：生抽、老抽、蜂蜜和 3 勺清水搅拌均匀备用。',
            '平底锅不放油，鸡皮朝下中小火煎至金黄出油，翻面再煎 2 分钟。',
            '倒入照烧汁，小火煮至浓稠收汁，期间翻面让两面都裹上酱汁。',
            '鸡腿切块铺在热米饭上，配上焯水后的西兰花，撒白芝麻。'
        ],
        tips: [
            '鸡皮朝下先煎出油，不用额外加油也不会粘锅。',
            '照烧汁收浓到冒大泡就关火，太干会发苦。'
        ],
        author: 'liuyang',
        authorName: '刘洋',
        submittedAt: '2026-12-17 09:12',
        status: 'approved',
        rejectReason: '',
        reviewedAt: '2026-12-17 15:42',
        reviewedBy: 'admin'
    },
    {
        id: 4,
        name: '奶油蘑菇意面',
        emoji: '🍝',
        image: '',
        badge: '30分钟',
        cats: ['清淡'],
        tags: ['奶香', '西式'],
        flavor: '咸鲜',
        type: '主食',
        spicy: 0,
        ingredients: ['奶制品', '菌菇', '主食'],
        scenes: ['午餐', '晚餐'],
        difficulty: '中等',
        kcal: 620,
        minutes: 30,
        time: '约30分钟',
        price: 30,
        materials: ['意大利面 100g', '口蘑 8个', '淡奶油 100ml', '黄油 15g', '洋葱 半个', '盐、黑胡椒 适量'],
        steps: [
            '口蘑切片，洋葱切末；意面按包装说明煮 8~10 分钟，捞出留少许面汤。',
            '黄油化开，炒香洋葱和口蘑，炒软后倒入淡奶油。',
            '加入煮好的意面翻炒，用面汤调节浓稠度，加盐和黑胡椒调味。'
        ],
        tips: [
            '淡奶油不要大火久煮，容易油水分离。',
            '留一点面汤，可以帮助酱汁更好地裹住意面。'
        ],
        author: 'mimi',
        authorName: '咪咪',
        submittedAt: '2026-12-16 21:05',
        status: 'rejected',
        rejectReason: '热量 620 kcal 与「清淡」分类不符，请调整分类或配方后重新提交。',
        reviewedAt: '2026-12-17 10:15',
        reviewedBy: 'admin'
    },
    {
        id: 5,
        name: '冰糖雪梨银耳羹',
        emoji: '🍐',
        image: '',
        badge: '40分钟',
        cats: ['汤品', '甜品'],
        tags: ['暖甜', '秋冬'],
        flavor: '甜香',
        type: '甜品',
        spicy: 0,
        ingredients: ['菌菇'],
        scenes: ['下午茶', '晚餐'],
        difficulty: '简单',
        kcal: 150,
        minutes: 40,
        time: '约40分钟',
        price: 8,
        materials: ['雪梨 1个', '干银耳 10g', '冰糖 20g', '枸杞 10粒', '红枣 3颗'],
        steps: [
            '银耳提前泡发，去掉根部撕成小朵；雪梨去皮切块。',
            '锅中加适量清水，放入银耳和红枣，大火煮开后转小火炖 20 分钟。',
            '加入雪梨块继续炖 10 分钟，放冰糖和枸杞再煮 5 分钟即可。'
        ],
        tips: [
            '银耳撕得越碎越容易出胶。',
            '冰糖最后放，太早放不容易煮出胶质。'
        ],
        author: 'zhangsan',
        authorName: '张三',
        submittedAt: '2026-12-18 11:20',
        status: 'pending',
        rejectReason: '',
        reviewedAt: '',
        reviewedBy: ''
    }
]
