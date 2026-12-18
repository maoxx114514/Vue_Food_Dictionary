<script setup>
/* ===================================================================
   MyDishes.vue —— 菜品管理（MYSQL：dish + 关联表）
   - 列表 / 筛选 / 分页 / 新增 / 编辑 / 删除 / 上下架 全部调用后端接口
   - 分类、口味、菜品类型、主要食材、适用场景来自已通过的字典项
   - 含所需食材、烹饪步骤、小贴士的完整编辑
   =================================================================== */
import { ref, reactive, computed, watch, nextTick, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
    createAdminDish,
    deleteAdminDish,
    getAdminDish,
    getAdminDishes,
    getPublicDictionaries,
    setAdminDishStatus,
    updateAdminDish
} from '../../api/index.js'
import { dishPayload, normalizeDish } from '../../utils/normalize.js'
import { canWrite } from '../../utils/adminAuth.js'
import ImageUploader from '../ImageUploader.vue'
import EmojiIcon from '../EmojiIcon.vue'
import { DISH_ICON_PRESETS, FALLBACK_DISH_ICON } from '../../utils/emojiIcons.js'

const iconOptions = [FALLBACK_DISH_ICON, ...DISH_ICON_PRESETS]
const writable = computed(() => canWrite())

/* -------------------- 字典 / 列表数据 -------------------- */
const dict = reactive({ categories: [], flavors: [], dishTypes: [], ingredients: [], scenes: [] })
const dictLoading = ref(false)

const rows = ref([])
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const editingId = ref(null)

const keyword = ref('')
const filterCat = ref('')
const page = ref(1)
const pageSize = 8

const dictNames = (key) => dict[key].map((item) => item.name)
const categoryNames = computed(() => dictNames('categories'))
const flavorNames = computed(() => dictNames('flavors'))
const typeNames = computed(() => dictNames('dishTypes'))
const ingredientNames = computed(() => dictNames('ingredients'))
const sceneNames = computed(() => dictNames('scenes'))

/* 编辑旧菜品时，若选项已被停用，也保证下拉里能看到当前值 */
function withSelected(base, selected) {
    const list = [...base]
    for (const item of selected || []) {
        if (item && !list.includes(item)) list.push(item)
    }
    return list
}

const difficultyOptions = ['简单', '中等', '困难']
const spicyOptions = [
    { label: '不辣', value: 0 },
    { label: '微辣', value: 1 },
    { label: '中辣', value: 2 },
    { label: '特辣', value: 3 }
]

async function loadDict() {
    dictLoading.value = true
    try {
        const data = await getPublicDictionaries()
        dict.categories = Array.isArray(data?.categories) ? data.categories : []
        dict.flavors = Array.isArray(data?.flavors) ? data.flavors : []
        dict.dishTypes = Array.isArray(data?.dishTypes) ? data.dishTypes : []
        dict.ingredients = Array.isArray(data?.ingredients) ? data.ingredients : []
        dict.scenes = Array.isArray(data?.scenes) ? data.scenes : []
    } catch (err) {
        ElMessage.error(err?.message || '加载字典失败')
    } finally {
        dictLoading.value = false
    }
}

async function load() {
    loading.value = true
    try {
        const data = await getAdminDishes({
            keyword: keyword.value.trim() || undefined,
            category: filterCat.value || undefined,
            page: page.value,
            pageSize
        })
        rows.value = (data.items || []).map(normalizeDish)
        total.value = Number(data.total || 0)
        if (page.value > 1 && !rows.value.length && total.value > 0) {
            page.value -= 1
            await load()
        }
    } catch (err) {
        ElMessage.error(err?.message || '加载菜品失败')
    } finally {
        loading.value = false
    }
}

let searchTimer
watch(keyword, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
        page.value = 1
        load()
    }, 300)
})
watch(filterCat, () => {
    page.value = 1
    load()
})

function resetFilter() {
    if (!keyword.value && !filterCat.value) return
    keyword.value = ''
    filterCat.value = ''
}

/* 表单里“标签”的可选项：从当前页菜品收集，也允许手动输入新标签 */
const tagOptions = computed(() => Array.from(new Set(rows.value.flatMap((r) => r.tags || []))))

/* -------------------- 新增 / 编辑弹窗 -------------------- */
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()

const emptyMaterial = () => ({ name: '', amount: '' })
const emptyForm = () => ({
    id: null,
    name: '',
    cats: [],
    tags: [],
    badge: '',
    kcal: 200,
    minutes: 30,
    time: '',
    price: 20,
    emoji: FALLBACK_DISH_ICON,
    image: '',
    flavor: '',
    type: '',
    difficulty: '简单',
    spicy: 0,
    ingredients: [],
    scenes: [],
    materials: [emptyMaterial()],
    steps: [''],
    tips: [''],
    status: true
})

const form = reactive(emptyForm())

const categoryOptions = computed(() => withSelected(categoryNames.value, form.cats))
const flavorOptions = computed(() => withSelected(flavorNames.value, form.flavor ? [form.flavor] : []))
const typeOptions = computed(() => withSelected(typeNames.value, form.type ? [form.type] : []))
const ingredientOptions = computed(() => withSelected(ingredientNames.value, form.ingredients))
const sceneOptions = computed(() => withSelected(sceneNames.value, form.scenes))

const rules = {
    name: [
        { required: true, message: '请输入菜品名称', trigger: 'blur' },
        { max: 50, message: '菜品名称最多 50 个字', trigger: 'blur' }
    ],
    cats: [{ required: true, type: 'array', message: '至少选择一个分类', trigger: 'change' }],
    flavor: [{ required: true, message: '请选择口味', trigger: 'change' }],
    type: [{ required: true, message: '请选择菜品类型', trigger: 'change' }],
    difficulty: [{ required: true, message: '请选择难度', trigger: 'change' }],
    ingredients: [{ required: true, type: 'array', message: '至少选择一个主要食材', trigger: 'change' }],
    scenes: [{ required: true, type: 'array', message: '至少选择一个适用场景', trigger: 'change' }]
}

function parseMaterial(raw) {
    const str = String(raw ?? '').trim()
    if (!str) return emptyMaterial()
    const match = str.match(/^(.+?)\s+(.+)$/)
    return match ? { name: match[1].trim(), amount: match[2].trim() } : { name: str, amount: '' }
}

function toTextList(list, fallback = ['']) {
    const arr = (Array.isArray(list) ? list : [])
        .map((item) => {
            if (item && typeof item === 'object') return String(item.text ?? item.name ?? item.content ?? '').trim()
            return String(item ?? '').trim()
        })
    return arr.length ? arr : fallback
}

function fillForm(dish) {
    const materials = Array.isArray(dish.materialItems) && dish.materialItems.length
        ? dish.materialItems.map((m) => ({ name: m.name || '', amount: m.amount || '' }))
        : toTextList(dish.materials, []).map(parseMaterial)
    Object.assign(form, {
        id: dish.id,
        name: dish.name || '',
        cats: [...(dish.cats || [])],
        tags: [...(dish.tags || [])],
        badge: dish.badge || '',
        kcal: Number(dish.kcal) || 0,
        minutes: Number(dish.minutes) || 1,
        time: dish.time || '',
        price: Number(dish.price) || 0,
        emoji: dish.emoji || FALLBACK_DISH_ICON,
        image: dish.image || '',
        flavor: dish.flavor || '',
        type: dish.type || '',
        difficulty: dish.difficulty || '简单',
        spicy: Number(dish.spicy) || 0,
        ingredients: [...(dish.ingredients || [])],
        scenes: [...(dish.scenes || [])],
        materials: materials.length ? materials : [emptyMaterial()],
        steps: toTextList(dish.steps),
        tips: toTextList(dish.tips),
        status: Boolean(dish.status)
    })
}

function openAdd() {
    isEdit.value = false
    Object.assign(form, emptyForm())
    form.materials = [emptyMaterial()]
    form.steps = ['']
    form.tips = ['']
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

async function openEdit(row) {
    editingId.value = row.id
    try {
        const data = await getAdminDish(row.id)
        const dish = normalizeDish(data)
        if (!dish) throw new Error('菜品不存在')
        isEdit.value = true
        fillForm(dish)
        dialogVisible.value = true
        nextTick(() => formRef.value?.clearValidate())
    } catch (err) {
        ElMessage.error(err?.message || '加载菜品详情失败')
    } finally {
        editingId.value = null
    }
}

function addMaterial() {
    form.materials.push(emptyMaterial())
}
function removeMaterial(index) {
    if (form.materials.length <= 1) return
    form.materials.splice(index, 1)
}
function addStep() {
    form.steps.push('')
}
function removeStep(index) {
    if (form.steps.length <= 1) return
    form.steps.splice(index, 1)
}
function moveStep(index, delta) {
    const target = index + delta
    if (target < 0 || target >= form.steps.length) return
    const [item] = form.steps.splice(index, 1)
    form.steps.splice(target, 0, item)
}
function addTip() {
    form.tips.push('')
}
function removeTip(index) {
    if (form.tips.length <= 1) return
    form.tips.splice(index, 1)
}

function validateDetail() {
    const materials = form.materials
        .map((m) => ({ name: String(m.name || '').trim(), amount: String(m.amount || '').trim() }))
        .filter((m) => m.name)
    if (form.materials.some((m) => !String(m.name || '').trim() && String(m.amount || '').trim())) {
        return '所需食材填写了用量，请补上食材名称'
    }
    if (!materials.length) return '至少填写一种所需食材'
    form.materials = materials

    form.steps = toTextList(form.steps, [])
    if (!form.steps.length) return '至少填写一个烹饪步骤'
    form.tips = toTextList(form.tips, [])
    if (!form.tips.length) return '至少填写一条小贴士'

    if (!Number.isInteger(Number(form.kcal)) || Number(form.kcal) < 0) return '热量需为不小于 0 的整数'
    if (!Number.isInteger(Number(form.minutes)) || Number(form.minutes) < 1) return '耗时需为不小于 1 的整数（分钟）'
    if (!Number.isFinite(Number(form.price)) || Number(form.price) < 0) return '参考价格不能小于 0'
    if (!Number.isInteger(Number(form.spicy)) || Number(form.spicy) < 0 || Number(form.spicy) > 3) return '辣度取值不正确'
    return ''
}

async function submit() {
    if (!writable.value) {
        ElMessage.warning('当前账号没有修改菜品的权限')
        return
    }
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    const detailError = validateDetail()
    if (detailError) {
        ElMessage.warning(detailError)
        return
    }
    saving.value = true
    try {
        const payload = dishPayload(form)
        if (isEdit.value) {
            await updateAdminDish(form.id, payload)
            ElMessage.success(`已更新「${form.name}」`)
        } else {
            await createAdminDish(payload)
            ElMessage.success(`已新增「${form.name}」`)
            if (keyword.value || filterCat.value) {
                keyword.value = ''
                filterCat.value = ''
            }
            page.value = 1
        }
        dialogVisible.value = false
        await load()
    } catch (err) {
        ElMessage.error(err?.message || '保存菜品失败')
    } finally {
        saving.value = false
    }
}

/* -------------------- 删除 / 上下架 -------------------- */
async function onDelete(row) {
    if (!writable.value) {
        ElMessage.warning('当前账号没有删除菜品的权限')
        return
    }
    try {
        await ElMessageBox.confirm(`确定删除菜品「${row.name}」吗？删除后无法恢复。`, '删除确认', {
            type: 'warning',
            confirmButtonText: '删除',
            cancelButtonText: '取消'
        })
    } catch {
        return
    }
    try {
        await deleteAdminDish(row.id)
        if (rows.value.length === 1 && page.value > 1) page.value -= 1
        ElMessage.success('已删除')
        await load()
    } catch (err) {
        ElMessage.error(err?.message || '删除失败')
    }
}

async function onStatusChange(row) {
    if (!writable.value) {
        row.status = !row.status
        ElMessage.warning('当前账号没有修改上架状态的权限')
        return
    }
    const next = row.status
    try {
        await setAdminDishStatus(row.id, next)
        ElMessage.success(`「${row.name}」已${next ? '上架' : '下架'}`)
    } catch (err) {
        row.status = !next
        ElMessage.error(err?.message || '修改上架状态失败')
    }
}

onMounted(async () => {
    await Promise.all([loadDict(), load()])
})
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">菜品管理</h2>
                <div class="page-sub">DISH MANAGEMENT · MYSQL</div>
            </div>
            <div class="page-actions">
                <el-tag effect="plain" class="mono">DATA SOURCE: MYSQL</el-tag>
            </div>
        </div>

        <div class="panel">
            <!-- 工具栏：左边筛选，右边新增 -->
            <div class="toolbar">
                <div class="toolbar-left">
                    <el-input v-model="keyword" placeholder="搜索菜品名称" clearable style="width: 220px">
                        <template #prefix>
                            <el-icon><Search /></el-icon>
                        </template>
                    </el-input>

                    <el-select v-model="filterCat" placeholder="按分类筛选" clearable style="width: 150px" :loading="dictLoading">
                        <el-option v-for="name in categoryNames" :key="name" :label="name" :value="name" />
                    </el-select>

                    <el-button @click="resetFilter">重置</el-button>
                </div>

                <div class="toolbar-right">
                    <span class="mono total-text">TOTAL {{ total }}</span>
                    <el-button type="primary" :disabled="!writable" @click="openAdd">
                        <el-icon><Plus /></el-icon>
                        新增菜品
                    </el-button>
                </div>
            </div>

            <!-- 菜品表格 -->
            <el-table v-loading="loading" :data="rows" row-key="id" style="width: 100%">
                <el-table-column prop="id" label="编号" width="62" align="center" />

                <el-table-column label="菜品" min-width="168">
                    <template #default="{ row }">
                        <EmojiIcon class="cell-emoji" :name="row.emoji" :size="18" />
                        <span class="cell-name">{{ row.name }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="分类" min-width="140">
                    <template #default="{ row }">
                        <div class="tag-list">
                            <el-tag v-for="c in row.cats" :key="c" size="small" effect="plain">{{ c }}</el-tag>
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="标签" min-width="140">
                    <template #default="{ row }">
                        <div class="tag-list">
                            <el-tag v-for="t in row.tags" :key="t" size="small" type="info" effect="plain">{{ t }}</el-tag>
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="热量" width="72" align="right">
                    <template #default="{ row }">
                        <span class="mono">{{ row.kcal }}</span>
                    </template>
                </el-table-column>

                <el-table-column prop="time" label="耗时" width="88" />

                <el-table-column label="角标" width="80" align="center">
                    <template #default="{ row }">
                        <el-tag size="small" type="warning" effect="plain">{{ row.badge }}</el-tag>
                    </template>
                </el-table-column>

                <el-table-column label="上架" width="76" align="center">
                    <template #default="{ row }">
                        <el-switch v-model="row.status" :disabled="!writable" @change="onStatusChange(row)" />
                    </template>
                </el-table-column>

                <el-table-column label="操作" width="104" align="center">
                    <template #default="{ row }">
                        <el-button link type="primary" :loading="editingId === row.id" :disabled="!writable"
                            @click="openEdit(row)">编辑</el-button>
                        <el-button link type="danger" :disabled="!writable" @click="onDelete(row)">删除</el-button>
                    </template>
                </el-table-column>
            </el-table>

            <div v-if="!loading && !rows.length" class="empty-wrap">
                <el-empty description="没有符合条件的菜品" :image-size="72" />
            </div>

            <div class="pager">
                <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total"
                    layout="total, prev, pager, next" @current-change="load" />
            </div>
        </div>

        <!-- 新增 / 编辑弹窗 -->
        <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑菜品' : '新增菜品'" width="780px"
            top="6vh" :close-on-click-modal="false">
            <el-form ref="formRef" :model="form" :rules="rules" label-width="112px">
                <el-form-item label="菜名" prop="name">
                    <el-input v-model.trim="form.name" placeholder="例如：香煎鸡胸杂粮碗" maxlength="50" />
                </el-form-item>

                <el-row :gutter="12">
                    <el-col :span="12">
                        <el-form-item label="分类" prop="cats">
                            <el-select v-model="form.cats" multiple placeholder="可多选" style="width: 100%">
                                <el-option v-for="name in categoryOptions" :key="name" :label="name" :value="name" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="口味" prop="flavor">
                            <el-select v-model="form.flavor" placeholder="单选" style="width: 100%">
                                <el-option v-for="name in flavorOptions" :key="name" :label="name" :value="name" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                </el-row>

                <el-row :gutter="12">
                    <el-col :span="12">
                        <el-form-item label="菜品类型" prop="type">
                            <el-select v-model="form.type" placeholder="单选" style="width: 100%">
                                <el-option v-for="name in typeOptions" :key="name" :label="name" :value="name" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="标签">
                            <el-select v-model="form.tags" multiple filterable allow-create default-first-option
                                placeholder="输入后回车可新建标签" style="width: 100%">
                                <el-option v-for="t in tagOptions" :key="t" :label="t" :value="t" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                </el-row>

                <el-row :gutter="12">
                    <el-col :span="12">
                        <el-form-item label="难度" prop="difficulty">
                            <el-select v-model="form.difficulty" style="width: 100%">
                                <el-option v-for="d in difficultyOptions" :key="d" :label="d" :value="d" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="辣度">
                            <el-select v-model="form.spicy" style="width: 100%">
                                <el-option v-for="s in spicyOptions" :key="s.value" :label="s.label" :value="s.value" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                </el-row>

                <el-form-item label="主要食材" prop="ingredients">
                    <el-select v-model="form.ingredients" multiple placeholder="可多选" style="width: 100%">
                        <el-option v-for="name in ingredientOptions" :key="name" :label="name" :value="name" />
                    </el-select>
                </el-form-item>

                <el-form-item label="适用场景" prop="scenes">
                    <el-select v-model="form.scenes" multiple placeholder="可多选" style="width: 100%">
                        <el-option v-for="name in sceneOptions" :key="name" :label="name" :value="name" />
                    </el-select>
                </el-form-item>

                <el-row :gutter="12">
                    <el-col :span="8">
                        <el-form-item label="热量(kcal)" label-width="110px">
                            <el-input-number v-model="form.kcal" :min="0" :max="99999" :step="10" style="width: 100%" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="8">
                        <el-form-item label="耗时(分钟)" label-width="110px">
                            <el-input-number v-model="form.minutes" :min="1" :max="9999" style="width: 100%" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="8">
                        <el-form-item label="参考价(元)" label-width="110px">
                            <el-input-number v-model="form.price" :min="0" :max="999999" :precision="2" :step="1"
                                style="width: 100%" />
                        </el-form-item>
                    </el-col>
                </el-row>

                <el-row :gutter="12">
                    <el-col :span="12">
                        <el-form-item label="耗时文字">
                            <el-input v-model.trim="form.time" placeholder="留空自动生成，如：约30分钟" maxlength="30" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="角标">
                            <el-input v-model.trim="form.badge" placeholder="留空自动生成，如：10分钟 / 早餐" maxlength="30" />
                        </el-form-item>
                    </el-col>
                </el-row>

                <el-form-item label="图标">
                    <div class="icon-picks">
                        <button v-for="icon in iconOptions" :key="icon" type="button" class="icon-pick"
                            :class="{ 'is-on': form.emoji === icon }" :title="`选择图标 ${icon}`"
                            :aria-label="`选择图标 ${icon}`" @click="form.emoji = icon">
                            <EmojiIcon :name="icon" :size="22" />
                        </button>
                    </div>
                    <div class="icon-hint">菜品图片留空时，前台卡片与教学弹窗会显示这个本地 SVG 图标</div>
                </el-form-item>

                <el-form-item label="菜品图片">
                    <ImageUploader v-model="form.image" :max-file-mb="10" />
                </el-form-item>

                <el-form-item label="所需食材">
                    <div class="dyn-list">
                        <div v-for="(m, i) in form.materials" :key="`m-${i}`" class="dyn-row">
                            <el-input v-model.trim="m.name" placeholder="食材名称，如：鸡胸肉" style="flex: 1" />
                            <el-input v-model.trim="m.amount" placeholder="用量，如：150g / 适量" style="width: 190px" />
                            <el-button link type="danger" :disabled="form.materials.length <= 1"
                                @click="removeMaterial(i)">删除</el-button>
                        </div>
                        <el-button link type="primary" @click="addMaterial">
                            <el-icon><Plus /></el-icon>
                            添加食材
                        </el-button>
                    </div>
                </el-form-item>

                <el-form-item label="烹饪步骤">
                    <div class="dyn-list">
                        <div v-for="(s, i) in form.steps" :key="`s-${i}`" class="dyn-row dyn-row-top">
                            <span class="step-no">{{ i + 1 }}</span>
                            <el-input v-model="form.steps[i]" type="textarea" :rows="2" maxlength="500"
                                placeholder="描述这一步做什么，例如：鸡胸肉切片，腌 10 分钟" style="flex: 1" />
                            <div class="dyn-ops">
                                <el-button link type="primary" :disabled="i === 0" @click="moveStep(i, -1)">上移</el-button>
                                <el-button link type="primary" :disabled="i === form.steps.length - 1"
                                    @click="moveStep(i, 1)">下移</el-button>
                                <el-button link type="danger" :disabled="form.steps.length <= 1"
                                    @click="removeStep(i)">删除</el-button>
                            </div>
                        </div>
                        <el-button link type="primary" @click="addStep">
                            <el-icon><Plus /></el-icon>
                            添加步骤
                        </el-button>
                    </div>
                </el-form-item>

                <el-form-item label="小贴士">
                    <div class="dyn-list">
                        <div v-for="(t, i) in form.tips" :key="`t-${i}`" class="dyn-row">
                            <el-input v-model="form.tips[i]" maxlength="500"
                                placeholder="例如：鸡胸肉不要煎太久，切开没有粉红色就好" style="flex: 1" />
                            <el-button link type="danger" :disabled="form.tips.length <= 1"
                                @click="removeTip(i)">删除</el-button>
                        </div>
                        <el-button link type="primary" @click="addTip">
                            <el-icon><Plus /></el-icon>
                            添加小贴士
                        </el-button>
                    </div>
                </el-form-item>

                <el-form-item label="上架状态">
                    <el-switch v-model="form.status" active-text="上架" inactive-text="下架" />
                </el-form-item>

                <p class="form-hint">
                    分类、口味、菜品类型、主要食材、适用场景都来自「字典管理」中已通过审核的选项；需要新增选项请先到字典管理添加。
                </p>
            </el-form>

            <template #footer>
                <el-button @click="dialogVisible = false">取消</el-button>
                <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<style scoped>
.total-text {
    font-size: 13.5px;
    letter-spacing: .05em;
    color: var(--el-text-color-secondary);
}

.cell-emoji {
    display: inline-block;
    margin-right: 6px;
    vertical-align: -4px;
}

.icon-picks {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.icon-pick {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border: 1px solid var(--el-border-color);
    border-radius: 8px;
    background: var(--el-fill-color-light);
    line-height: 1;
    cursor: pointer;
    transition: border-color .15s ease, background .15s ease;
}

.icon-pick:hover {
    border-color: var(--el-color-primary);
}

.icon-pick.is-on {
    border-color: var(--el-color-primary);
    background: rgba(245, 165, 36, .14);
}

.icon-hint {
    width: 100%;
    margin-top: 2px;
    font-size: 13px;
    line-height: 1.5;
    color: var(--el-text-color-secondary);
}

.cell-name {
    font-weight: 500;
    color: var(--el-text-color-primary);
}

.tag-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

.empty-wrap {
    padding: 22px 0 6px;
}

.dyn-list {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.dyn-row {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
}

.dyn-row-top {
    align-items: flex-start;
}

.step-no {
    flex: 0 0 26px;
    height: 28px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    margin-top: 2px;
    font-size: 12px;
    font-weight: 600;
    color: var(--el-color-primary);
    border: 1px solid var(--el-color-primary);
}

.dyn-ops {
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding-top: 2px;
}

.form-hint {
    margin: 4px 0 0;
    font-size: 13px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
}
</style>
