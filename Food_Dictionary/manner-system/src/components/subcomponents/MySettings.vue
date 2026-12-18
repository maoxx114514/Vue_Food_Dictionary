<script setup>
/* ===================================================================
   MySettings.vue —— 系统设置
   10 项设置都来自 mock 的 settingList，按 type 渲染成 input / select / switch / number
   保存、恢复默认目前只在前端演示，不写数据库
   =================================================================== */
import { reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { settingList } from '../../mock/data.js'

// 把 settingList 转成 { siteName: '一日食光', ... } 这样的响应式对象
const form = reactive(
    settingList.reduce((acc, item) => {
        acc[item.key] = item.value
        return acc
    }, {})
)

const groups = [
    { title: '基础信息', code: 'BASIC', items: settingList.slice(0, 3) },
    { title: '界面与个性化', code: 'APPEARANCE', items: settingList.slice(3, 7) },
    { title: '其他设置', code: 'OTHERS', items: settingList.slice(7, 10) }
]

function onSave() {
    ElMessage.success('配置已保存（静态演示，尚未写入数据库）')
}

function onReset() {
    settingList.forEach((item) => {
        form[item.key] = item.value
    })
    ElMessage.info('已恢复默认配置')
}
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">系统设置</h2>
                <div class="page-sub">SYSTEM SETTINGS · STATIC DATA</div>
            </div>
            <div class="page-actions">
                <el-tag effect="plain" class="mono">DATA SOURCE: MOCK</el-tag>
            </div>
        </div>

        <div class="panel setting-panel">
            <el-form :model="form" label-width="200px" class="setting-form">
                <template v-for="group in groups" :key="group.title">
                    <div class="group-head">
                        <span class="group-title">{{ group.title }}</span>
                        <span class="group-code mono">{{ group.code }}</span>
                    </div>

                    <el-form-item v-for="item in group.items" :key="item.key" :label="item.label">
                        <el-input v-if="item.type === 'input'" v-model="form[item.key]" />
                        <el-select v-else-if="item.type === 'select'" v-model="form[item.key]" style="width: 100%">
                            <el-option v-for="opt in item.options" :key="opt" :label="opt" :value="opt" />
                        </el-select>
                        <el-input-number v-else-if="item.type === 'number'" v-model="form[item.key]" :min="1"
                            :max="100" />
                        <el-switch v-else-if="item.type === 'switch'" v-model="form[item.key]" />
                    </el-form-item>
                </template>
            </el-form>

            <div class="setting-footer">
                <el-button type="primary" @click="onSave">保存配置</el-button>
                <el-button @click="onReset">恢复默认</el-button>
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

.setting-footer {
    display: flex;
    gap: 10px;
    margin-top: 22px;
    padding-top: 16px;
    border-top: 1px solid var(--el-border-color-lighter);
}
</style>
