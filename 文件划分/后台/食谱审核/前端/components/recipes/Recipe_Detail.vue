<!-- [文件说明] 食谱详情弹窗：显示食谱基本信息、食材、步骤和小贴士，并提供审核操作。 -->

<template>
    <el-dialog :model-value="props.visible" title="食谱详情" width="680px" @update:model-value="setVisible">
        <template v-if="props.recipe">
            <el-descriptions :column="2" border>
                <el-descriptions-item label="名称" :span="2">{{ props.recipe.name }}</el-descriptions-item>
                <el-descriptions-item label="提交人">
                    {{ props.recipe.submitterUsername || props.recipe.submitterNickname || '—' }}
                </el-descriptions-item>
                <el-descriptions-item label="状态">
                    <el-tag :type="recipeStatusTag(props.recipe.status)">
                        {{ recipeStatusText(props.recipe.status) }}
                    </el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="口味">{{ props.recipe.flavor || '—' }}</el-descriptions-item>
                <el-descriptions-item label="场景">
                    {{ (props.recipe.scenes || []).join('、') || '—' }}
                </el-descriptions-item>
                <el-descriptions-item label="热量">{{ props.recipe.kcal }} kcal</el-descriptions-item>
                <el-descriptions-item label="耗时">{{ props.recipe.minutes }} 分钟</el-descriptions-item>
            </el-descriptions>

            <div class="detail-block">
                <h3>所需食材</h3>
                <div v-if="props.recipe.materialItems && props.recipe.materialItems.length" class="chips">
                    <el-tag v-for="(item, index) in props.recipe.materialItems" :key="index" type="info"
                        effect="plain">
                        {{ item.name }} {{ item.amount }}
                    </el-tag>
                </div>
                <p v-else class="muted">暂无食材</p>
            </div>

            <div class="detail-block">
                <h3>烹饪步骤</h3>
                <ol v-if="props.recipe.steps && props.recipe.steps.length" class="steps">
                    <li v-for="(step, index) in props.recipe.steps" :key="index">{{ step }}</li>
                </ol>
                <p v-else class="muted">暂无步骤</p>
            </div>

            <div class="detail-block">
                <h3>小贴士</h3>
                <ul v-if="props.recipe.tips && props.recipe.tips.length" class="tips">
                    <li v-for="(tip, index) in props.recipe.tips" :key="index">{{ tip }}</li>
                </ul>
                <p v-else class="muted">暂无小贴士</p>
            </div>
        </template>

        <template #footer>
            <el-button @click="close">关闭</el-button>
            <el-button v-if="props.recipe && props.recipe.status !== 'approved'" type="danger" plain
                @click="remove">删除</el-button>
            <el-button v-if="props.recipe && props.recipe.status === 'pending'" type="danger"
                @click="reject">驳回</el-button>
            <el-button v-if="props.recipe && props.recipe.status === 'pending'" type="primary"
                @click="approve">通过</el-button>
        </template>
    </el-dialog>
</template>

<script setup>
import { recipeStatusTag, recipeStatusText } from '../../utils/index.js'

const props = defineProps({
    // 弹窗是否显示，由父组件控制
    visible: { type: Boolean, default: false },
    // 当前查看的食谱；还没有选中时可以是 null
    recipe: { type: Object, default: null }
})

// 关闭、通过、驳回、删除都通知父组件处理
const emit = defineEmits(['update:visible', 'approve', 'reject', 'remove'])

// el-dialog 关闭时会传出新的显示状态，这里原样交给父组件
function setVisible(value) {
    emit('update:visible', value)
}

function close() {
    emit('update:visible', false)
}

function approve() {
    if (props.recipe) emit('approve', props.recipe)
}

function reject() {
    if (props.recipe) emit('reject', props.recipe)
}

function remove() {
    if (props.recipe) emit('remove', props.recipe)
}
</script>

<style scoped>
.detail-block {
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px dashed var(--arc-line-strong);
}

.detail-block h3 {
    margin: 0 0 8px;
    padding-left: 10px;
    border-left: 3px solid var(--arc-blue);
    color: var(--arc-ink);
    font-size: 15px;
    font-weight: 800;
    line-height: 1.25;
}

.chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.steps,
.tips {
    margin: 0;
    padding-left: 22px;
    line-height: 1.9;
    color: var(--arc-text-regular);
}

.muted {
    margin: 0;
    color: var(--arc-muted);
}
</style>
