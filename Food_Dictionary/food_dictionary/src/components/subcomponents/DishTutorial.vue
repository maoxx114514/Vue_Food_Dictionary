<script setup>
// [文件说明] 烹饪教学弹窗组件


import { computed, watch } from 'vue'
import { useInteractionStore } from '../../stores/interaction.js'

// 弹窗是否显示
const visible = defineModel({ type: Boolean, default: false })

// 组件属性
const props = defineProps({
    dish: {
        type: Object,
        default: null
    }
})

// 点赞收藏状态实例
const interaction = useInteractionStore()

// 监听状态变化并刷新数据
watch(
    () => (visible.value && props.dish ? `${props.dish.id || ''}:${props.dish.name || ''}` : ''),
    (key) => {
        if (key && props.dish) interaction.addHistory(props.dish)
    }
)

// 教学弹窗顶部的基础信息
const meta = computed(() => {
    const d = props.dish
    if (!d) return ''
    const base = `${d.flavor} · ${d.time}`
    return `${base} · 约 ${d.kcal} kcal`
})

// 食材兼容展示文本或 { name, amount } 对象
// 把食材对象或文本转成显示文本
function materialLabel(m) {
    if (m && typeof m === 'object') return [m.name, m.amount].filter(Boolean).join(' ')
    return String(m ?? '')
}
</script>

<template>
    <el-dialog v-model="visible" width="760px" top="6vh" class="tutorial-dialog" append-to-body>
        <template #header>
            <div v-if="dish" class="tut-head">
                <div class="tut-emoji">
                    <img :src="dish.imageUrl || dish.icon" :alt="dish.name" style="width:34px;height:34px" />
                </div>
                <div>
                    <div class="tut-name">{{ dish.name }}</div>
                    <div class="tut-meta">{{ meta }}</div>
                </div>
            </div>
        </template>

        <div v-if="dish" class="tut-body">

            <div class="tut-tags">
                <el-tag v-if="dish.flavor" type="success" effect="plain" round>{{ dish.flavor }}</el-tag>
                <el-tag v-for="s in dish.scenes" :key="'s-' + s" type="info" effect="plain" round>{{ s }}</el-tag>
            </div>

            <section>
                <h4 class="tut-section-title">所需食材</h4>
                <div class="tut-materials">
                    <span v-for="(m, index) in dish.materials" :key="index" class="tut-material">{{ materialLabel(m) }}</span>
                </div>
            </section>

            <section>
                <h4 class="tut-section-title">烹饪步骤</h4>
                <el-steps class="tut-steps" direction="vertical" :active="dish.steps.length" process-status="finish">
                    <el-step v-for="(step, index) in dish.steps" :key="index" :title="`第 ${index + 1} 步`"
                        :description="step" />
                </el-steps>
            </section>

            <section v-if="dish.tips && dish.tips.length">
                <h4 class="tut-section-title">小贴士</h4>
                <ul class="tut-tips">
                    <li v-for="(tip, index) in dish.tips" :key="index">{{ tip }}</li>
                </ul>
            </section>
        </div>

        <template #footer>
            <el-button type="primary" round @click="visible = false">学会了，关闭</el-button>
        </template>
    </el-dialog>
</template>

<style scoped>
.tut-head {
    display: flex;
    align-items: center;
    gap: 14px;
}

.tut-emoji {
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    flex: none;
    border-radius: 16px;
    background: #F3EBDF;
    font-size: 32px;
}

.tut-name {
    font-size: 20px;
    font-weight: 700;
    color: #241F1A;
}

.tut-meta {
    margin-top: 5px;
    font-size: 13px;
    color: #8C847A;
}

.tut-body {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.tut-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.tut-section-title {
    margin: 0 0 10px;
    padding-left: 10px;
    border-left: 3px solid #2F5D3A;
    font-size: 14.5px;
    font-weight: 700;
    line-height: 1.2;
    color: #2F5D3A;
}

.tut-materials {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.tut-material {
    padding: 6px 12px;
    border: 1px solid #EFE5D8;
    border-radius: 10px;
    background: #FBF7F1;
    font-size: 13.5px;
    color: #5B4E42;
}

.tut-steps :deep(.el-step__title) {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.9;
    color: #241F1A;
}

.tut-steps :deep(.el-step__description) {
    padding-right: 0;
    font-size: 14px;
    line-height: 1.7;
    color: #5B4E42;
}

.tut-steps :deep(.el-step__icon) {
    background: #F3E4CB;
    border-color: #D9B98C;
    color: #241F1A;
}

.tut-steps :deep(.el-step__head.is-finish) {
    border-color: #2F5D3A;
}

.tut-steps :deep(.el-step__line) {
    background: #EADFD0;
}

.tut-tips {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.tut-tips li {
    position: relative;
    padding: 9px 12px 9px 34px;
    border-radius: 10px;
    background: #FBF7F1;
    font-size: 13.5px;
    line-height: 1.6;
    color: #5B4E42;
}

.tut-tips li::before {
    content: '';
    position: absolute;
    top: 11px;
    left: 12px;
    width: 16px;
    height: 16px;
    background: url('/icons/emoji/1f4a1.svg') center / contain no-repeat;
}
</style>
