<script setup>
/* ===================================================================
   MySettings.vue —— 系统设置（数据库：sys_setting）
   仅保留 4 项真实生效的设置：
   - siteName  站点名称（前台顶栏）
   - slogan    首页标语（首页大标题）
   - showKcal  前台显示热量（菜品卡片与教学弹窗）
   - uploadLimit 图片大小上限(MB)（上传校验与后台上传组件）
   =================================================================== */
import { reactive, ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getAdminSettings, updateAdminSetting } from '../../api/index.js'
import { canWrite } from '../../utils/adminAuth.js'

const loading = ref(false)
const saving = ref(false)
const writable = computed(() => canWrite())

const items = ref([])
const defaults = {}
const form = reactive({
    siteName: '',
    slogan: '',
    showKcal: true,
    uploadLimit: 10
})

const FIELD_META = {
    siteName: { label: '站点名称', desc: '显示在前台顶栏左上角，例如「一日食光」', maxlength: 20 },
    slogan: { label: '首页标语', desc: '显示在首页轮播第一屏的大标题，例如「今天吃什么？」', maxlength: 40 },
    showKcal: { label: '前台显示热量', desc: '关闭后菜品卡片与烹饪教学弹窗不再显示热量', type: 'switch' },
    uploadLimit: { label: '图片大小上限（MB）', desc: '前台头像、食谱图片，以及后台菜品图片单张大小上限（1~20）', type: 'number' }
}

const groups = computed(() => [
    { title: '基础信息', code: 'BASIC', keys: ['siteName', 'slogan'] },
    { title: '前台与上传', code: 'FRONTEND & UPLOAD', keys: ['showKcal', 'uploadLimit'] }
].map((g) => ({ ...g, items: g.keys.filter((k) => items.value.includes(k)) })).filter((g) => g.items.length))

function applyToForm(parsed) {
    form.siteName = parsed.siteName?.value ?? ''
    form.slogan = parsed.slogan?.value ?? ''
    form.showKcal = parsed.showKcal?.section === 'bool' ? parsed.showKcal.value : true
    form.uploadLimit = parsed.uploadLimit?.section === 'num' ? parsed.uploadLimit.value : 10
}

function applySettings(rows) {
    const parsed = {}
    for (const row of rows) {
        if (row.key === 'siteName') parsed.siteName = { section: 'text', value: String(row.value ?? '') }
        else if (row.key === 'slogan') parsed.slogan = { section: 'text', value: String(row.value ?? '') }
        else if (row.key === 'showKcal') parsed.showKcal = { section: 'bool', value: String(row.value) === 'true' }
        else if (row.key === 'uploadLimit') parsed.uploadLimit = { section: 'num', value: Number(row.value) || 10 }
    }
    items.value = rows.map((r) => r.key)
    for (const row of rows) defaults[row.key] = row.value
    applyToForm({
        siteName: parsed.siteName || { value: '' },
        slogan: parsed.slogan || { value: '' },
        showKcal: parsed.showKcal || { section: 'bool', value: true },
        uploadLimit: parsed.uploadLimit || { section: 'num', value: 10 }
    })
}

async function load() {
    loading.value = true
    try {
        const data = await getAdminSettings()
        applySettings(data.items || [])
    } catch (err) {
        ElMessage.error(err?.message || '加载系统设置失败')
    } finally {
        loading.value = false
    }
}

async function onSave() {
    if (!writable.value) {
        ElMessage.warning('当前账号没有修改系统设置的权限')
        return
    }
    if (!form.siteName.trim()) return ElMessage.warning('「站点名称」不能为空')
    if (!form.slogan.trim()) return ElMessage.warning('「首页标语」不能为空')
    if (!Number.isInteger(Number(form.uploadLimit)) || Number(form.uploadLimit) < 1 || Number(form.uploadLimit) > 20) {
        return ElMessage.warning('「图片大小上限」需在 1~20 之间')
    }
    saving.value = true
    try {
        const payload = {
            siteName: form.siteName.trim(),
            slogan: form.slogan.trim(),
            showKcal: form.showKcal,
            uploadLimit: Number(form.uploadLimit)
        }
        for (const key of Object.keys(payload)) {
            await updateAdminSetting(key, payload[key])
        }
        ElMessage.success('设置已保存')
        await load()
    } catch (err) {
        ElMessage.error(err?.message || '保存失败')
    } finally {
        saving.value = false
    }
}

function onReset() {
    const parsed = {}
    for (const key of items.value) {
        if (key === 'showKcal') parsed.showKcal = { section: 'bool', value: defaults.showKcal === 'true' }
        else if (key === 'uploadLimit') parsed.uploadLimit = { section: 'num', value: Number(defaults.uploadLimit) || 10 }
    }
    applyToForm({
        siteName: { value: defaults.siteName || '' },
        slogan: { value: defaults.slogan || '' },
        showKcal: parsed.showKcal || { section: 'bool', value: true },
        uploadLimit: parsed.uploadLimit || { section: 'num', value: 10 }
    })
    ElMessage.info('已恢复为已保存的配置')
}

onMounted(load)
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">系统设置</h2>
                <div class="page-sub">SYSTEM SETTINGS · MYSQL</div>
            </div>
            <div class="page-actions">
                <el-tag effect="plain" class="mono">DATA SOURCE: MYSQL</el-tag>
            </div>
        </div>

        <div v-loading="loading" class="panel setting-panel">
            <el-form :model="form" label-width="200px" class="setting-form">
                <template v-for="group in groups" :key="group.title">
                    <div class="group-head">
                        <span class="group-title">{{ group.title }}</span>
                        <span class="group-code mono">{{ group.code }}</span>
                    </div>

                    <el-form-item v-for="key in group.items" :key="key" :label="FIELD_META[key]?.label || key">
                        <div class="setting-control">
                            <el-switch v-if="FIELD_META[key]?.type === 'switch'" v-model="form[key]" />
                            <el-input-number v-else-if="FIELD_META[key]?.type === 'number'" v-model="form[key]"
                                :min="1" :max="20" />
                            <el-input v-else v-model="form[key]" :maxlength="FIELD_META[key]?.maxlength || 40"
                                show-word-limit />
                            <div class="setting-desc">{{ FIELD_META[key]?.desc }}</div>
                        </div>
                    </el-form-item>
                </template>
                <div v-if="!loading && groups.length === 0" class="setting-empty">暂无可配置的设置项</div>
            </el-form>

            <div class="setting-footer">
                <el-button type="primary" :loading="saving" :disabled="!writable" @click="onSave">保存配置</el-button>
                <el-button :disabled="saving" @click="onReset">恢复已保存值</el-button>
                <span v-if="!writable" class="readonly-tip">当前账号为只读角色，不能修改系统设置</span>
            </div>
        </div>
    </div>
</template>

<style scoped>
.setting-panel {
    max-width: 820px;
}

.group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 4px 0 14px;
    padding-bottom: 8px;
    border-bottom: 1px dashed var(--el-border-color);
}

.group-title {
    font-size: 15.5px;
    font-weight: 600;
    color: var(--el-color-primary);
    letter-spacing: .03em;
}

.group-code {
    font-size: 11.5px;
    letter-spacing: .12em;
    color: #6B7A84;
}

.setting-form {
    margin-bottom: 6px;
}

.setting-control {
    width: 100%;
}

.setting-desc {
    margin-top: 4px;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--el-text-color-secondary);
}

.setting-empty {
    padding: 24px 0;
    text-align: center;
    color: var(--el-text-color-secondary);
}

.setting-footer {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 22px;
    padding-top: 16px;
    border-top: 1px solid var(--el-border-color-lighter);
}

.readonly-tip {
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
}
</style>
