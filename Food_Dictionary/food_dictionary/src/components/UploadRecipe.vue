<script setup>
/* ===================================================================
   UploadRecipe.vue —— 上传 / 编辑食谱
   路由：/home/upload（编辑：/home/upload?edit=<食谱id>）
   表单分四块：基本信息 / 所需食材 / 烹饪步骤 / 小贴士
   - 食材、步骤、小贴士都可以动态「添加 / 删除」，步骤还支持上下调整顺序
   - 提交后写入 recipe store（状态 = 待审核），进入「个人中心 → 我的食谱」查看进度
   - 接后端时：把 recipeStore.addRecipe / updateRecipe 换成接口提交即可
   =================================================================== */
import { reactive, ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { storeToRefs } from 'pinia'
import { useDishStore } from '../stores/dish.js'
import { useRecipeStore } from '../stores/recipe.js'
import { useUserStore } from '../stores/user.js'
import { useDictionaryStore } from '../stores/dictionary.js'
import OptionAdder from './OptionAdder.vue'
import ImageUploader from './ImageUploader.vue'
import EmojiIcon from './EmojiIcon.vue'
import { difficultyOptions } from '../data/options.js'
import { DISH_ICON_PRESETS } from '../utils/emojiIcons.js'
import { relativeUploadUrl } from '../utils/url.js'

const route = useRoute()
const router = useRouter()
const dishStore = useDishStore()
const recipeStore = useRecipeStore()
const user = useUserStore()
const dictStore = useDictionaryStore()
const { dishes } = storeToRefs(dishStore)

/* 分类 / 口味 / 菜品类型 / 主要食材 / 适用场景 来自动态字典：
   - 已通过审核的选项 + 本次新提交的「待审」选项都会显示
   - 正在编辑的食谱里用到的旧选项（万一被管理员停用）也保留显示，避免编辑时丢字段 */
function optionsFor(dim, selected) {
    const list = dictStore.namesFor(dim, { includePending: true })
    const picked = Array.isArray(selected) ? selected : selected ? [selected] : []
    const extra = picked.filter((v) => v && !list.includes(v))
    return [...list, ...extra]
}
const categoryOptions = computed(() => optionsFor('categories', form.cats))
const flavorOptions = computed(() => optionsFor('flavors', form.flavor))
const typeOptions = computed(() => optionsFor('dishTypes', form.type))
const ingredientOptions = computed(() => optionsFor('ingredients', form.ingredients))
const sceneOptions = computed(() => optionsFor('scenes', form.scenes))

const spicyOptions = [
    { label: '不辣', value: 0 },
    { label: '微辣', value: 1 },
    { label: '中辣', value: 2 },
    { label: '特辣', value: 3 }
]

/* 图标选择：本地 SVG 图标（emoji 字符串只作为图标关键字保存） */
const emojiPresets = DISH_ICON_PRESETS

/* -------------------- 表单数据 -------------------- */
const emptyMaterial = () => ({ name: '', amount: '' })
const emptyStep = () => ({ text: '' })
const emptyTip = () => ({ text: '' })

const createEmptyForm = () => ({
    name: '',
    cats: [],
    flavor: '',
    type: '主食',
    spicy: 0,
    ingredients: [],
    scenes: [],
    difficulty: '',
    tags: [],
    kcal: 300,
    minutes: 15,
    price: 20,
    badge: '',
    emoji: '🍳',
    image: '',
    materials: [emptyMaterial()],
    steps: [emptyStep()],
    tips: [emptyTip()]
})

const form = reactive(createEmptyForm())

/* 标签候选项：从现有菜品里收集 */
const tagOptions = computed(() =>
    Array.from(new Set(dishes.value.flatMap((d) => d.tags || [])))
)

/* -------------------- 编辑模式 -------------------- */
const editId = computed(() => String(route.query.edit || ''))
const isEdit = computed(() => !!editId.value)

/* 把 "鸡胸肉 150g" 拆回 食材 / 用量 两个输入框 */
function splitMaterial(text) {
    const value = String(text || '').trim()
    if (!value) return emptyMaterial()
    const match = value.match(/^(.+?)\s+(.+)$/)
    return match ? { name: match[1], amount: match[2] } : { name: value, amount: '' }
}

async function loadForEdit(id) {
    const recipe = await recipeStore.getRecipeById(id)
    if (!recipe) {
        ElMessage.warning('没有找到要编辑的食谱')
        router.replace({ path: '/home/profile', query: { tab: 'recipes' } })
        return
    }
    Object.assign(form, {
        name: recipe.name || '',
        cats: [...(recipe.cats || [])],
        flavor: recipe.flavor || '',
        type: recipe.type || '主食',
        spicy: recipe.spicy ?? 0,
        ingredients: [...(recipe.ingredients || [])],
        scenes: [...(recipe.scenes || [])],
        difficulty: recipe.difficulty || '',
        tags: [...(recipe.tags || [])],
        kcal: recipe.kcal ?? 300,
        minutes: recipe.minutes ?? 15,
        price: recipe.price ?? 20,
        badge: recipe.badge || '',
        emoji: recipe.emoji || '🍳',
        image: recipe.image || '',
        materials: recipe.materials?.length
            ? recipe.materials.map((m) => splitMaterial(m))
            : [emptyMaterial()],
        steps: recipe.steps?.length
            ? recipe.steps.map((text) => ({ text }))
            : [emptyStep()],
        tips: recipe.tips?.length
            ? recipe.tips.map((text) => ({ text }))
            : [emptyTip()]
    })
}

function resetForm() {
    if (isEdit.value) loadForEdit(editId.value)
    else Object.assign(form, createEmptyForm())
}

const loadingForm = ref(false)

async function prepareEdit(id) {
    loadingForm.value = true
    try {
        await recipeStore.load(true)
        await loadForEdit(id)
    } finally {
        loadingForm.value = false
    }
}

onMounted(() => {
    dishStore.fetchDishes(true)
    if (editId.value) prepareEdit(editId.value)
})

/* 同一个页面里从「编辑」切到「新增」或切换编辑对象时重新加载 */
watch(editId, (id) => {
    if (id) prepareEdit(id)
    else Object.assign(form, createEmptyForm())
})

/* -------------------- 多选 / 单选切换 -------------------- */
function toggle(list, item) {
    const index = list.indexOf(item)
    if (index > -1) list.splice(index, 1)
    else list.push(item)
}

function pickSingle(key, value) {
    form[key] = value
}

/* 待审核的选项不能选用（审核通过后刷新字典才能用） */
function canPick(dim, value, alreadySelected) {
    if (dictStore.isPending(dim, value) && !alreadySelected) {
        ElMessage.warning(`「${value}」还在审核中，管理员通过后才能选用`)
        return false
    }
    return true
}

function toggleChip(dim, list, item) {
    if (list.includes(item)) {
        toggle(list, item)
        return
    }
    if (!canPick(dim, item, false)) return
    toggle(list, item)
}

function pickChip(dim, key, value) {
    if (form[key] === value) return
    if (!canPick(dim, value, false)) return
    pickSingle(key, value)
}

/* -------------------- 动态行：食材 / 步骤 / 小贴士 -------------------- */
function addMaterial() {
    form.materials.push(emptyMaterial())
}
function removeMaterial(index) {
    form.materials.splice(index, 1)
}

function addStep() {
    form.steps.push(emptyStep())
}
function removeStep(index) {
    if (form.steps.length <= 1) {
        ElMessage.warning('至少保留一个烹饪步骤')
        return
    }
    form.steps.splice(index, 1)
}
function moveStep(index, offset) {
    const target = index + offset
    if (target < 0 || target >= form.steps.length) return
    const [item] = form.steps.splice(index, 1)
    form.steps.splice(target, 0, item)
}

function addTip() {
    form.tips.push(emptyTip())
}
function removeTip(index) {
    form.tips.splice(index, 1)
}

/* -------------------- 校验 + 提交 -------------------- */
const existingNames = computed(() => {
    const names = new Set(dishes.value.map((d) => d.name))
    for (const r of recipeStore.recipes) {
        if (String(r.id) !== editId.value) names.add(r.name)
    }
    return names
})

function validateForm() {
    const name = form.name.trim()
    if (!name) {
        ElMessage.warning('请填写食谱名称')
        return false
    }
    if (Array.from(name).length > 20) {
        ElMessage.warning('食谱名称最多 20 个字')
        return false
    }
    if (existingNames.value.has(name)) {
        ElMessage.warning(`已经有同名菜品 / 食谱「${name}」，请换一个名字`)
        return false
    }
    if (!form.cats.length) {
        ElMessage.warning('请至少选择一个分类')
        return false
    }
    if (!form.flavor) {
        ElMessage.warning('请选择口味')
        return false
    }
    if (!form.type) {
        ElMessage.warning('请选择菜品类型')
        return false
    }
    if (!form.ingredients.length) {
        ElMessage.warning('请至少选择一种主要食材')
        return false
    }
    if (!form.scenes.length) {
        ElMessage.warning('请至少选择一个适用场景')
        return false
    }
    if (!form.difficulty) {
        ElMessage.warning('请选择难度')
        return false
    }
    if (!Number.isFinite(form.kcal) || form.kcal < 0) {
        ElMessage.warning('请填写正确的热量（kcal）')
        return false
    }
    if (!Number.isFinite(form.minutes) || form.minutes <= 0) {
        ElMessage.warning('请填写正确的耗时（分钟）')
        return false
    }
    if (!Number.isFinite(form.price) || form.price < 0) {
        ElMessage.warning('请填写正确的参考价格')
        return false
    }
    if (!form.materials.some((m) => m.name.trim())) {
        ElMessage.warning('至少填写一种食材')
        return false
    }
    if (!form.steps.some((s) => s.text.trim())) {
        ElMessage.warning('至少填写一个烹饪步骤')
        return false
    }
    if (!form.tips.some((t) => t.text.trim())) {
        ElMessage.warning('至少填写一条小贴士')
        return false
    }
    return true
}

function buildPayload() {
    const materials = form.materials
        .map((m) => `${m.name.trim()} ${m.amount.trim()}`.trim())
        .filter(Boolean)
    const steps = form.steps.map((s) => s.text.trim()).filter(Boolean)
    const tips = form.tips.map((t) => t.text.trim()).filter(Boolean)
    const tags = Array.from(new Set(form.tags.map((t) => String(t).trim()).filter(Boolean)))
    const name = form.name.trim()
    const minutes = Number(form.minutes)

    return {
        name,
        cats: [...form.cats],
        tags,
        badge: form.badge.trim() || `${minutes}分钟`,
        kcal: Number(form.kcal),
        time: `约${minutes}分钟`,
        minutes,
        price: Number(form.price),
        emoji: form.emoji || '🍳',
        image: relativeUploadUrl(form.image.trim()),
        flavor: form.flavor,
        type: form.type,
        spicy: Number(form.spicy),
        ingredients: [...form.ingredients],
        scenes: [...form.scenes],
        difficulty: form.difficulty,
        materials,
        steps,
        tips
    }
}

const submitting = ref(false)

async function submit() {
    if (submitting.value) return
    if (!validateForm()) return
    const payload = buildPayload()

    submitting.value = true
    try {
        if (isEdit.value) {
            await recipeStore.updateRecipe(editId.value, payload)
            ElMessage.success('已重新提交审核，请等待后台审核')
        } else {
            await recipeStore.addRecipe(payload)
            ElMessage.success('已提交审核，审核通过后会展示在全部餐食里')
        }
        router.push({ path: '/home/profile', query: { tab: 'recipes' } })
    } catch (err) {
        ElMessage.error(err?.message || '提交失败，请稍后重试')
    } finally {
        submitting.value = false
    }
}

function cancel() {
    router.push({ path: '/home/profile', query: { tab: 'recipes' } })
}
</script>

<template>
    <div class="upload-page" v-loading="loadingForm" element-loading-text="正在加载食谱…"
        element-loading-background="rgba(251, 247, 241, .72)">
        <header class="page-head">
            <div>
                <h2 class="page-title">{{ isEdit ? '编辑食谱' : '上传食谱' }}</h2>
                <p class="page-desc">
                    {{ isEdit
                        ? '修改食谱内容后需要重新提交审核，审核通过后才会展示在「全部餐食」里。'
                        : '分享你的拿手菜：填好基本信息、所需食材、烹饪步骤和小贴士，提交后等待后台审核。' }}
                </p>
            </div>
            <span class="upload-author">提交人：{{ user.profile.nickname || user.profile.username }}</span>
        </header>

        <div class="upload-notice">
            提交后食谱会进入 manner-system 管理后台审核，审核通过后才会写入菜品库并在「全部餐食」中展示；提交后可在「个人中心 → 我的食谱」查看审核进度与驳回原因。
            分类 / 口味 / 菜品类型 / 主要食材 / 适用场景 都可以点「＋ 自定义」补充，新增的选项会提交给后台「待审核」，管理员审核通过后才能选用，并在筛选和智能推荐里出现。
        </div>

        <!-- ================= 基本信息 ================= -->
        <section class="upload-card">
            <div class="card-head">
                <h3>基本信息</h3>
                <span>带 <em>*</em> 为必填项</span>
            </div>

            <div class="field-grid">
                <div class="field">
                    <label class="field-label">食谱名称 <em>*</em></label>
                    <el-input v-model.trim="form.name" maxlength="20" show-word-limit placeholder="例如：番茄炖牛腩"
                        clearable />
                </div>
                <div class="field">
                    <label class="field-label">图标<span class="field-rule">本地 SVG 图标</span></label>
                    <div class="emoji-field">
                        <div class="emoji-picks">
                            <button v-for="emoji in emojiPresets" :key="emoji" type="button" class="emoji-pick"
                                :class="{ 'is-on': form.emoji === emoji }" :title="`选择图标 ${emoji}`"
                                :aria-label="`选择图标 ${emoji}`" @click="form.emoji = emoji">
                                <EmojiIcon :name="emoji" :size="22" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="field">
                <label class="field-label">分类 <em>*</em><span class="field-rule">可多选 · 可自定义</span></label>
                <div class="chip-row">
                    <el-check-tag v-for="c in categoryOptions" :key="c" :checked="form.cats.includes(c)"
                        :class="{ 'chip-pending': dictStore.isPending('categories', c) }"
                        @change="toggleChip('categories', form.cats, c)">
                        {{ c }}<span v-if="dictStore.isPending('categories', c)" class="pending-tag">待审</span>
                    </el-check-tag>
                    <OptionAdder dimension="categories" @added="(name) => toggle(form.cats, name)" />
                </div>
            </div>

            <div class="field">
                <label class="field-label">口味 <em>*</em><span class="field-rule">单选 · 可自定义</span></label>
                <div class="chip-row">
                    <el-check-tag v-for="f in flavorOptions" :key="f" :checked="form.flavor === f"
                        :class="{ 'chip-pending': dictStore.isPending('flavors', f) }"
                        @change="pickChip('flavors', 'flavor', f)">
                        {{ f }}<span v-if="dictStore.isPending('flavors', f)" class="pending-tag">待审</span>
                    </el-check-tag>
                    <OptionAdder dimension="flavors" @added="(name) => pickSingle('flavor', name)" />
                </div>
            </div>

            <div class="field">
                <label class="field-label">菜品类型 <em>*</em><span class="field-rule">智能推荐搭配用 · 可自定义</span></label>
                <div class="chip-row">
                    <el-check-tag v-for="t in typeOptions" :key="t" :checked="form.type === t"
                        :class="{ 'chip-pending': dictStore.isPending('dishTypes', t) }"
                        @change="pickChip('dishTypes', 'type', t)">
                        {{ t }}<span v-if="dictStore.isPending('dishTypes', t)" class="pending-tag">待审</span>
                    </el-check-tag>
                    <OptionAdder dimension="dishTypes" @added="(name) => pickSingle('type', name)" />
                </div>
            </div>

            <div class="field">
                <label class="field-label">主要食材 <em>*</em><span class="field-rule">可多选 · 可自定义，用于全部餐食按食材筛选和智能推荐忌口</span></label>
                <div class="chip-row">
                    <el-check-tag v-for="item in ingredientOptions" :key="item"
                        :checked="form.ingredients.includes(item)"
                        :class="{ 'chip-pending': dictStore.isPending('ingredients', item) }"
                        @change="toggleChip('ingredients', form.ingredients, item)">
                        {{ item }}<span v-if="dictStore.isPending('ingredients', item)" class="pending-tag">待审</span>
                    </el-check-tag>
                    <OptionAdder dimension="ingredients" @added="(name) => toggle(form.ingredients, name)" />
                </div>
            </div>

            <div class="field">
                <label class="field-label">适用场景 <em>*</em><span class="field-rule">可多选 · 可自定义</span></label>
                <div class="chip-row">
                    <el-check-tag v-for="item in sceneOptions" :key="item" :checked="form.scenes.includes(item)"
                        :class="{ 'chip-pending': dictStore.isPending('scenes', item) }"
                        @change="toggleChip('scenes', form.scenes, item)">
                        {{ item }}<span v-if="dictStore.isPending('scenes', item)" class="pending-tag">待审</span>
                    </el-check-tag>
                    <OptionAdder dimension="scenes" @added="(name) => toggle(form.scenes, name)" />
                </div>
            </div>

            <div class="field-two">
                <div class="field">
                    <label class="field-label">难度 <em>*</em></label>
                    <div class="chip-row">
                        <el-check-tag v-for="d in difficultyOptions" :key="d" :checked="form.difficulty === d"
                            @change="pickSingle('difficulty', d)">
                            {{ d }}
                        </el-check-tag>
                    </div>
                </div>
                <div class="field">
                    <label class="field-label">辣度</label>
                    <div class="chip-row">
                        <el-check-tag v-for="s in spicyOptions" :key="s.value" :checked="form.spicy === s.value"
                            @change="pickSingle('spicy', s.value)">
                            {{ s.label }}
                        </el-check-tag>
                    </div>
                </div>
            </div>

            <div class="field-grid">
                <div class="field">
                    <label class="field-label">标签<span class="field-rule">可选，输入后回车自定义</span></label>
                    <el-select v-model="form.tags" multiple filterable allow-create default-first-option
                        placeholder="例如：高蛋白、家常" style="width: 100%">
                        <el-option v-for="t in tagOptions" :key="t" :label="t" :value="t" />
                    </el-select>
                </div>
                <div class="field">
                    <label class="field-label">角标<span class="field-rule">留空自动用耗时</span></label>
                    <el-input v-model.trim="form.badge" maxlength="8" placeholder="例如：早餐 / 15分钟" />
                </div>
            </div>

            <div class="field-three">
                <div class="field">
                    <label class="field-label">热量（kcal） <em>*</em></label>
                    <el-input-number v-model="form.kcal" :min="0" :max="5000" :step="10" controls-position="right"
                        style="width: 100%" />
                </div>
                <div class="field">
                    <label class="field-label">耗时（分钟） <em>*</em></label>
                    <el-input-number v-model="form.minutes" :min="1" :max="600" :step="5" controls-position="right"
                        style="width: 100%" />
                </div>
                <div class="field">
                    <label class="field-label">参考价格（元/份） <em>*</em></label>
                    <el-input-number v-model="form.price" :min="0" :max="9999" :step="1" controls-position="right"
                        style="width: 100%" />
                </div>
            </div>

            <div class="field">
                <label class="field-label">菜品图片<span class="field-rule">添加图片 · 留空则显示所选图标</span></label>
                <ImageUploader v-model="form.image" />
            </div>
        </section>

        <!-- ================= 所需食材 ================= -->
        <section class="upload-card">
            <div class="card-head">
                <h3>所需食材 <em>*</em></h3>
                <span>至少填写一种，展示在烹饪教学的「所需食材」里</span>
            </div>

            <div class="material-list">
                <div v-for="(item, index) in form.materials" :key="index" class="material-row">
                    <span class="row-index">{{ index + 1 }}</span>
                    <el-input v-model.trim="item.name" class="material-name" placeholder="食材名称，如：鸡胸肉" />
                    <el-input v-model.trim="item.amount" class="material-amount" placeholder="用量，如：150g / 适量" />
                    <button type="button" class="row-del" :disabled="form.materials.length <= 1" title="删除这一行"
                        @click="removeMaterial(index)">删除</button>
                </div>
            </div>

            <el-button round class="add-row-btn" @click="addMaterial">＋ 添加食材</el-button>
        </section>

        <!-- ================= 烹饪步骤 ================= -->
        <section class="upload-card">
            <div class="card-head">
                <h3>烹饪步骤 <em>*</em></h3>
                <span>按做菜顺序填写，可以自由添加步骤、调整顺序</span>
            </div>

            <div class="step-list">
                <div v-for="(item, index) in form.steps" :key="index" class="step-row">
                    <span class="step-no">{{ index + 1 }}</span>
                    <el-input v-model="item.text" type="textarea" :autosize="{ minRows: 2, maxRows: 5 }" maxlength="300"
                        placeholder="描述这一步要做什么，例如：鸡胸肉切片，腌 10 分钟" />
                    <div class="step-side">
                        <button type="button" class="mini-btn" :disabled="index === 0" title="上移"
                            @click="moveStep(index, -1)">↑</button>
                        <button type="button" class="mini-btn" :disabled="index === form.steps.length - 1" title="下移"
                            @click="moveStep(index, 1)">↓</button>
                        <button type="button" class="mini-btn is-danger" :disabled="form.steps.length <= 1"
                            title="删除这一步" @click="removeStep(index)">×</button>
                    </div>
                </div>
            </div>

            <el-button round class="add-row-btn" @click="addStep">＋ 添加步骤</el-button>
        </section>

        <!-- ================= 小贴士 ================= -->
        <section class="upload-card">
            <div class="card-head">
                <h3>小贴士 <em>*</em></h3>
                <span>至少填写一条做菜小经验，展示在烹饪教学的「小贴士」里</span>
            </div>

            <div class="tip-list">
                <div v-for="(item, index) in form.tips" :key="index" class="tip-row">
                    <EmojiIcon class="tip-icon" name="💡" :size="17" />
                    <el-input v-model="item.text" maxlength="200" placeholder="例如：鸡胸肉不要煎太久，不然会柴" />
                    <button type="button" class="row-del" :disabled="form.tips.length <= 1" title="删除这条小贴士"
                        @click="removeTip(index)">删除</button>
                </div>
            </div>

            <el-button round class="add-row-btn" @click="addTip">＋ 添加小贴士</el-button>
        </section>

        <!-- ================= 底部操作 ================= -->
        <div class="upload-actions">
            <el-button type="primary" round size="large" :loading="submitting" :disabled="submitting"
                @click="submit">
                {{ isEdit ? '重新提交审核' : '提交审核' }}
            </el-button>
            <el-button round size="large" @click="resetForm">{{ isEdit ? '恢复原内容' : '重置表单' }}</el-button>
            <el-button round size="large" @click="cancel">取消</el-button>
        </div>
    </div>
</template>

<style scoped>
.upload-page {
    max-width: 1328px;
    margin: 0 auto;
    padding: 16px 24px 0;
}

.page-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 8px 16px;
    margin: 4px 4px 14px;
}

.upload-author {
    padding: 4px 12px;
    border-radius: 999px;
    background: #FBF7F1;
    border: 1px solid #EFE5D8;
    font-size: 12.5px;
    color: #8C847A;
}

.upload-notice {
    margin-bottom: 14px;
    padding: 12px 16px;
    border-radius: 14px;
    background: #F3F8EC;
    border: 1px solid #D6E1D7;
    font-size: 13px;
    line-height: 1.7;
    color: #2F5D3A;
}

.upload-card {
    margin-bottom: 14px;
    padding: 20px 26px 24px;
    background: #FBF7F1;
    border-radius: 22px;
    box-shadow: 0 12px 30px rgba(120, 95, 70, .06);
}

.card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 14px;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px dashed #EADFD0;
}

.card-head h3 {
    margin: 0;
    font-size: 17px;
    font-weight: 800;
    color: #241F1A;
}

.card-head h3 em,
.field-label em {
    color: #A8452F;
    font-style: normal;
}

.card-head span {
    font-size: 12.5px;
    color: #8C847A;
}

.field-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 18px;
}

.field-two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 18px;
}

.field-three {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px 18px;
}

.field {
    margin-bottom: 14px;
    min-width: 0;
}

.field-grid .field,
.field-two .field,
.field-three .field {
    margin-bottom: 0;
}

.field:last-child {
    margin-bottom: 0;
}

.field-label {
    display: block;
    margin-bottom: 8px;
    font-size: 13.5px;
    font-weight: 700;
    color: #3B342C;
}

.field-rule {
    margin-left: 6px;
    font-size: 12px;
    font-weight: 400;
    color: #A99C8C;
}

.chip-row {
    display: flex;
    flex-wrap: wrap;
    /* 注意：不要改成 stretch，否则「＋ 自定义」展开面板变高时会把同排已有标签拉伸 */
    align-items: flex-start;
    gap: 8px;
}

/* 多选/单选标签：改为奶油配色，和「全部餐食」的筛选标签统一 */
.upload-page :deep(.el-check-tag) {
    flex: 0 0 auto;
    align-self: flex-start;
    height: auto;
    padding: 6px 14px;
    border: 1px solid transparent;
    border-radius: 999px;
    background: #F5EFE5;
    color: #5F574D;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    transition: background .15s ease, color .15s ease, border-color .15s ease;
}

.upload-page :deep(.el-check-tag:hover) {
    background: #EFE6D9;
    color: #2E2823;
}

.upload-page :deep(.el-check-tag.is-checked) {
    border-color: #B9CCB0;
    background: #D9E5D3;
    color: #2F5D3A;
    font-weight: 700;
}

/* 用户刚自定义、还没经过后台审核的选项 */
.pending-tag {
    display: inline-block;
    margin-left: 4px;
    padding: 0 5px;
    border-radius: 999px;
    background: #F5E6C8;
    color: #8A6A2F;
    font-size: 10px;
    font-weight: 700;
    line-height: 1.6;
    vertical-align: 1px;
}

.upload-page :deep(.el-check-tag.is-checked) .pending-tag {
    background: #F2D9A6;
    color: #6E5220;
}

.upload-page :deep(.el-check-tag.chip-pending) {
    cursor: not-allowed;
    opacity: .72;
}

.emoji-field {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

.emoji-picks {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.emoji-pick {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border: 1.5px solid #EADFD0;
    border-radius: 9px;
    background: #FFFDF9;
    line-height: 1;
    cursor: pointer;
    transition: border-color .15s ease, background .15s ease;
}

.emoji-pick:hover {
    border-color: #D9B98C;
    background: #FFF8EF;
}

.emoji-pick.is-on {
    border-color: #2F5D3A;
    background: #E3EFD8;
}

/* ---------- 动态行 ---------- */
.material-list,
.step-list,
.tip-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.material-row,
.tip-row {
    display: flex;
    align-items: center;
    gap: 10px;
}

.material-name {
    flex: 2;
    min-width: 0;
}

.material-amount {
    flex: 1;
    min-width: 0;
}

.row-index,
.step-no {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    flex: none;
    border-radius: 50%;
    background: #F3E4CB;
    color: #7A5A2E;
    font-size: 13px;
    font-weight: 700;
}

.step-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
}

.step-no {
    margin-top: 4px;
}

.step-row> :deep(.el-textarea) {
    flex: 1;
    min-width: 0;
}

.step-side {
    display: flex;
    flex: none;
    gap: 6px;
    padding-top: 2px;
}

.mini-btn {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 1.5px solid #EADFD0;
    border-radius: 9px;
    background: #FFFDF9;
    color: #6B5F52;
    font-family: inherit;
    font-size: 14px;
    cursor: pointer;
    transition: border-color .15s ease, background .15s ease, color .15s ease;
}

.mini-btn:hover:not(:disabled) {
    border-color: #2F5D3A;
    background: #F3F8EC;
    color: #2F5D3A;
}

.mini-btn.is-danger:hover:not(:disabled) {
    border-color: #A8452F;
    background: #FBE2DC;
    color: #A8452F;
}

.mini-btn:disabled,
.row-del:disabled {
    opacity: .4;
    cursor: not-allowed;
}

.row-del {
    flex: none;
    padding: 6px 12px;
    border: 1.5px solid #EADFD0;
    border-radius: 999px;
    background: #FFFDF9;
    color: #8C847A;
    font-family: inherit;
    font-size: 12.5px;
    cursor: pointer;
    transition: border-color .15s ease, background .15s ease, color .15s ease;
}

.row-del:hover:not(:disabled) {
    border-color: #A8452F;
    background: #FBE2DC;
    color: #A8452F;
}

.tip-icon {
    flex: none;
}

.tip-row> :deep(.el-input) {
    flex: 1;
    min-width: 0;
}

.add-row-btn {
    margin-top: 12px;
    border-style: dashed;
    border-color: #D9C7AE;
    background: #FFFDF9;
    color: #6B5F52;
}

.add-row-btn:hover,
.add-row-btn:focus-visible {
    border-color: #2F5D3A;
    background: #F3F8EC;
    color: #2F5D3A;
}

/* ---------- 底部操作 ---------- */
.upload-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 4px 4px 6px;
}

.upload-actions :deep(.el-button) {
    margin-left: 0;
}

@media (max-width: 820px) {
    .upload-page {
        padding: 12px 14px 0;
    }

    .upload-card {
        padding: 16px 16px 18px;
        border-radius: 18px;
    }

    .field-grid,
    .field-two,
    .field-three {
        grid-template-columns: 1fr;
    }

    .material-row {
        flex-wrap: wrap;
    }

    .material-name,
    .material-amount {
        flex: 1 1 calc(50% - 20px);
    }

    .step-side {
        flex-direction: column;
    }
}
</style>
