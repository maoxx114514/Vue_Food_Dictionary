<!-- [文件说明] 上传/编辑食谱页 -->

<template>
    <div class="upload-page" v-loading="loadingForm" element-loading-text="正在加载食谱…"
        element-loading-background="rgba(238, 249, 255, .78)">
        <header class="page-head">
            <span class="page-kicker">FOOD ARCHIVE / SHARE A RECIPE</span>
            <h2 class="page-title">{{ isEdit ? '编辑食谱' : '上传食谱' }}</h2>
            <p class="page-desc">提交后由后台审核，通过后会显示在「全部餐食」里。</p>
        </header>

        <section class="card">
            <h3>基本信息</h3>
            <div class="grid-2">
                <div class="field">
                    <label>食谱名称 *</label>
                    <el-input v-model.trim="form.name" maxlength="20" show-word-limit placeholder="例如：番茄炖牛腩" />
                </div>
                <div class="field">
                    <label>图标</label>
                    <div class="icon-list">
                        <button v-for="icon in DISH_ICON_OPTIONS" :key="icon" type="button"
                            :class="{ on: form.icon === icon }" @click="form.icon = icon">
                            <img :src="icon" :alt="icon" style="width:26px;height:26px" />
                        </button>
                    </div>
                </div>
            </div>

            <div class="field">
                <label>口味 * <span>单选</span></label>
                <div class="chips">
                    <el-check-tag v-for="f in flavorOptions" :key="f" :checked="form.flavor === f"
                        @change="form.flavor = f">{{ f }}</el-check-tag>
                </div>
            </div>

            <div class="field">
                <label>适用场景 * <span>可多选</span></label>
                <div class="chips">
                    <el-check-tag v-for="s in sceneOptions" :key="s" :checked="form.scenes.includes(s)"
                        @change="toggleScene(s)">{{ s }}</el-check-tag>
                </div>
            </div>

            <!-- 菜品图片：选填，上传后优先显示图片 -->
            <div class="field">
                <label>菜品图片 <span>选填，不上传时显示图标</span></label>
                <Image v-model="form.image" />
            </div>

            <div class="grid-2">
                <div class="field">
                    <label>热量（kcal） *</label>
                    <el-input-number v-model="form.kcal" :min="0" :max="5000" :step="10" style="width: 100%" />
                </div>
                <div class="field">
                    <label>耗时（分钟） *</label>
                    <el-input-number v-model="form.minutes" :min="1" :max="600" :step="5" style="width: 100%" />
                </div>
            </div>
        </section>

        <section class="card">
            <h3>所需食材 *</h3>
            <div v-for="(item, index) in form.materials" :key="index" class="row">
                <span>{{ index + 1 }}</span>
                <el-input v-model.trim="item.name" placeholder="食材名称" />
                <el-input v-model.trim="item.amount" placeholder="用量" />
                <el-button link type="danger" :disabled="form.materials.length <= 1"
                    @click="form.materials.splice(index, 1)">删除</el-button>
            </div>
            <el-button size="small" @click="form.materials.push({ name: '', amount: '' })">＋ 添加食材</el-button>
        </section>

        <section class="card">
            <h3>烹饪步骤 *</h3>
            <div v-for="(item, index) in form.steps" :key="index" class="row">
                <span>{{ index + 1 }}</span>
                <el-input v-model="item.text" type="textarea" :autosize="{ minRows: 2, maxRows: 5 }" maxlength="300" />
                <el-button link :disabled="index === 0" @click="moveStep(index, -1)">↑</el-button>
                <el-button link :disabled="index === form.steps.length - 1" @click="moveStep(index, 1)">↓</el-button>
                <el-button link type="danger" :disabled="form.steps.length <= 1"
                    @click="form.steps.splice(index, 1)">删除</el-button>
            </div>
            <el-button size="small" @click="form.steps.push({ text: '' })">＋ 添加步骤</el-button>
        </section>

        <section class="card">
            <h3>小贴士 *</h3>
            <div v-for="(item, index) in form.tips" :key="index" class="row">
                <img :src="'/icons/1f4a1.svg'" alt="" style="width:18px;height:18px" />
                <el-input v-model="item.text" maxlength="200" placeholder="做菜小经验" />
                <el-button link type="danger" :disabled="form.tips.length <= 1"
                    @click="form.tips.splice(index, 1)">删除</el-button>
            </div>
            <el-button size="small" @click="form.tips.push({ text: '' })">＋ 添加小贴士</el-button>
        </section>

        <div class="actions">
            <el-button type="primary" size="large" :loading="submitting" @click="submit">
                {{ isEdit ? '重新提交审核' : '提交审核' }}
            </el-button>
            <el-button size="large" @click="resetForm">{{ isEdit ? '恢复原内容' : '重置' }}</el-button>
            <el-button size="large" @click="router.push({ path: '/home/profile', query: { tab: 'recipes' } })">
                取消
            </el-button>
        </div>
    </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { storeToRefs } from 'pinia'
import { useDishStore } from '../../store/dish.js'
import { useRecipeStore } from '../../store/recipe.js'
import { useDictStore } from '../../store/dict.js'
import { DISH_ICON_OPTIONS } from '../../utils/config.js'
import Image from './Image.vue'

// 路由相关实例
const route = useRoute()
// 路由实例
const router = useRouter()
// 菜品状态实例
const dishStore = useDishStore()
// 我的食谱状态实例
const recipeStore = useRecipeStore()
// 字典状态实例
const dictStore = useDictStore()
const { dishes } = storeToRefs(dishStore)

// 创建空白食谱表单
const createEmptyForm = () => ({
    name: '',
    flavor: '',
    scenes: [],
    kcal: 300,
    minutes: 15,
    icon: '/icons/1f373.svg',
    image: '', // 上传后的图片地址，为空时显示图标
    materials: [{ name: '', amount: '' }],
    steps: [{ text: '' }],
    tips: [{ text: '' }]
})

// 页面表单数据
const form = reactive(createEmptyForm())
// 编辑数据加载状态
const loadingForm = ref(false)
// 提交中状态
const submitting = ref(false)
// 当前编辑的食谱编号
const editId = computed(() => String(route.query.edit || ''))
// 是否为编辑模式
const isEdit = computed(() => !!editId.value)

// 口味可选项
const flavorOptions = computed(() => dictStore.namesFor('flavors'))
// 场景可选项
const sceneOptions = computed(() => dictStore.namesFor('scenes'))

// 把文本或对象格式的食材统一为对象
function splitMaterial(item) {
    // 兼容两种格式：文本 "鸡胸肉 150g" 或对象 { name, amount }
    if (item && typeof item === 'object') {
        return { name: String(item.name || ''), amount: String(item.amount || '') }
    }
    const value = String(item || '').trim()
    const match = value.match(/^(.+?)\s+(.+)$/)
    return match ? { name: match[1], amount: match[2] } : { name: value, amount: '' }
}

// 读取食谱详情并回填表单
async function loadForEdit(id) {
    const recipe = await recipeStore.get(id)
    if (!recipe) {
        ElMessage.warning('没有找到要编辑的食谱')
        router.replace({ path: '/home/profile', query: { tab: 'recipes' } })
        return
    }
    Object.assign(form, {
        name: recipe.name || '',
        flavor: recipe.flavor || '',
        scenes: [...(recipe.scenes || [])],
        kcal: recipe.kcal ?? 300,
        minutes: recipe.minutes ?? 15,
        icon: recipe.icon || '/icons/1f373.svg',
        image: recipe.imagePath || '',
        materials: recipe.materialItems?.length
            ? recipe.materialItems.map((m) => ({ name: m.name || '', amount: m.amount || '' }))
            : recipe.materials?.length ? recipe.materials.map(splitMaterial) : [{ name: '', amount: '' }],
        steps: recipe.steps?.length ? recipe.steps.map((text) => ({ text })) : [{ text: '' }],
        tips: recipe.tips?.length ? recipe.tips.map((text) => ({ text })) : [{ text: '' }]
    })
}

// 进入编辑前加载食谱
async function prepareEdit(id) {
    loadingForm.value = true
    try {
        await recipeStore.load(true)
        await loadForEdit(id)
    } finally {
        loadingForm.value = false
    }
}

// 重置或重新加载表单
function resetForm() {
    if (isEdit.value) loadForEdit(editId.value)
    else Object.assign(form, createEmptyForm())
}

// 切换场景多选
function toggleScene(scene) {
    const index = form.scenes.indexOf(scene)
    if (index > -1) form.scenes.splice(index, 1)
    else form.scenes.push(scene)
}

// 上移或下移烹饪步骤
function moveStep(index, offset) {
    const target = index + offset
    if (target < 0 || target >= form.steps.length) return
    const [item] = form.steps.splice(index, 1)
    form.steps.splice(target, 0, item)
}

// 页面初始化时加载数据
onMounted(() => {
    dishStore.load(true)
    dictStore.load(true)
    if (editId.value) prepareEdit(editId.value)
    if (!dictStore.loaded) dictStore.load()
})

// 监听状态变化并刷新数据
watch(editId, (id) => {
    if (id) prepareEdit(id)
    else Object.assign(form, createEmptyForm())
})

// 已有菜品/食谱名称（用于重名校验）
const existingNames = computed(() => {
    const names = new Set(dishes.value.map((d) => d.name))
    for (const r of recipeStore.recipes) {
        if (String(r.id) !== editId.value) names.add(r.name)
    }
    return names
})

// 校验表单必填项和长度
function validateForm() {
    const name = form.name.trim()
    const checks = [
        [!name, '请填写食谱名称'],
        [Array.from(name).length > 20, '食谱名称最多 20 个字'],
        [existingNames.value.has(name), `已经有同名菜品 / 食谱「${name}」`],
        [!form.flavor, '请选择口味'],
        [!form.scenes.length, '请至少选择一个适用场景'],
        [!Number.isFinite(form.kcal) || form.kcal < 0, '请填写正确的热量'],
        [!Number.isFinite(form.minutes) || form.minutes <= 0, '请填写正确的耗时'],
        [!form.materials.some((m) => m.name.trim()), '至少填写一种食材'],
        [!form.steps.some((s) => s.text.trim()), '至少填写一个烹饪步骤'],
        [!form.tips.some((t) => t.text.trim()), '至少填写一条小贴士']
    ]
    const failed = checks.find(([bad]) => bad)
    if (failed) {
        ElMessage.warning(failed[1])
        return false
    }
    return true
}

// 整理提交给后端的食谱数据
function buildPayload() {
    const minutes = Number(form.minutes)
    return {
        name: form.name.trim(),
        flavor: form.flavor,
        scenes: [...form.scenes],
        kcal: Number(form.kcal),
        minutes,
        time: `约${minutes}分钟`,
        badge: `${minutes}分钟`,
        icon: form.icon || '/icons/1f373.svg',
        imageUrl: form.image || '',
        materials: form.materials
            .map((m) => `${m.name.trim()} ${m.amount.trim()}`.trim())
            .filter(Boolean),
        steps: form.steps.map((s) => s.text.trim()).filter(Boolean),
        tips: form.tips.map((t) => t.text.trim()).filter(Boolean)
    }
}

// 校验并提交食谱表单
async function submit() {
    if (submitting.value || !validateForm()) return
    submitting.value = true
    try {
        const payload = buildPayload()
        if (isEdit.value) {
            await recipeStore.update(editId.value, payload)
            ElMessage.success('已重新提交审核')
        } else {
            await recipeStore.add(payload)
            ElMessage.success('已提交审核')
        }
        router.push({ path: '/home/profile', query: { tab: 'recipes' } })
    } catch (err) {
        ElMessage.error(err.message || '提交失败，请稍后重试')
    } finally {
        submitting.value = false
    }
}
</script>

<style scoped>
.upload-page {
    max-width: 1328px;
    margin: 0 auto;
    padding: 16px 24px 0;
}

.page-head {
    margin: 2px 0 16px;
}

.page-title {
    margin: 0;
    font-size: 29px;
}

.page-desc {
    margin: 8px 0 0;
    color: var(--arc-muted);
}

.card {
    margin-bottom: 14px;
    padding: 22px 24px;
    border: 1px solid var(--arc-line);
    border-radius: 14px;
    background-color: var(--arc-paper);
    background-image:
        radial-gradient(rgba(22, 54, 95, .035) 1px, transparent 1px),
        linear-gradient(180deg, rgba(255, 255, 255, .65), rgba(255, 255, 255, .1));
    background-size: 14px 14px, 100% 100%;
    box-shadow: 6px 7px 0 var(--arc-shadow), 0 18px 36px rgba(30, 98, 164, .12);
}

.card h3 {
    margin: 0 0 16px;
    padding-left: 12px;
    border-left: 4px solid var(--arc-blue);
    color: var(--arc-ink);
    font-size: 17px;
    font-weight: 800;
    line-height: 1.2;
}

.field {
    margin-bottom: 14px;
}

.field label {
    display: block;
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
    color: #2F5C88;
}

.field label span {
    margin-left: 8px;
    color: var(--arc-muted);
    font-weight: normal;
}

.grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 18px;
}

.chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.icon-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.icon-list button {
    width: 34px;
    height: 34px;
    border: 1px solid var(--arc-line);
    border-radius: 8px;
    background: var(--arc-paper);
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .06);
    cursor: pointer;
    transition: background .15s ease, border-color .15s ease, box-shadow .15s ease, transform .15s ease;
}

.icon-list button:hover {
    border-color: #69B9FF;
    background: #EEF9FF;
    transform: translate(-1px, -1px);
}

.icon-list button.on {
    border-color: var(--arc-blue);
    background: #E3F6FF;
    box-shadow: 2px 2px 0 var(--arc-yellow);
}

.row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 10px;
}

.row > span {
    width: 20px;
    padding-top: 6px;
    color: var(--arc-muted);
    font-weight: 700;
}

.actions {
    display: flex;
    gap: 12px;
    padding: 8px 0 24px;
}

@media (max-width: 700px) {
    .upload-page {
        padding: 12px 14px 0;
    }

    .grid-2 {
        grid-template-columns: 1fr;
    }
}
</style>
