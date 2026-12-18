<script setup>
/* ===================================================================
   DishTutorial.vue —— 烹饪教学弹窗
   点击“全部餐食”里的菜品卡片时打开，展示：
   所需食材 → 烹饪步骤（el-steps） → 小贴士
   用法：<DishTutorial v-model="visible" :dish="activeDish" />
   =================================================================== */
import { computed, watch } from 'vue'
import { useInteractionStore } from '../stores/interaction.js'
import { useSettingsStore } from '../stores/settings.js'
import EmojiIcon from './EmojiIcon.vue'

// v-model：控制弹窗显示/隐藏
const visible = defineModel({ type: Boolean, default: false })

const props = defineProps({
    dish: {
        type: Object,
        default: null
    }
})

const interaction = useInteractionStore()
const settings = useSettingsStore()

/* 弹窗一旦打开某道菜，就记一条浏览记录（需要登录，后端去重、置顶、最多保留 10 条） */
watch(
    () => (visible.value && props.dish ? `${props.dish.id || ''}:${props.dish.name || ''}` : ''),
    (key) => {
        if (key && props.dish) interaction.addHistory(props.dish)
    }
)

/* 头部一行小信息：口味 · 难度 · 耗时 · 热量（热量是否显示受系统设置控制） */
const meta = computed(() => {
    const d = props.dish
    if (!d) return ''
    const base = `${d.flavor} · ${d.difficulty} · ${d.time}`
    return settings.showKcal ? `${base} · 约 ${d.kcal} kcal` : base
})
</script>

<template>
    <el-dialog v-model="visible" width="760px" top="6vh" class="tutorial-dialog" append-to-body>
        <template #header>
            <div v-if="dish" class="tut-head">
                <div class="tut-emoji">
                    <EmojiIcon :name="dish.emoji" :size="34" />
                </div>
                <div>
                    <div class="tut-name">{{ dish.name }}</div>
                    <div class="tut-meta">{{ meta }}</div>
                </div>
            </div>
        </template>

        <div v-if="dish" class="tut-body">
            <!-- 标签 / 场景 -->
            <div class="tut-tags">
                <el-tag v-for="t in dish.tags" :key="t" effect="plain" round>{{ t }}</el-tag>
                <el-tag v-for="s in dish.scenes" :key="'s-' + s" type="info" effect="plain" round>{{ s }}</el-tag>
            </div>

            <!-- 所需食材 -->
            <section>
                <h4 class="tut-section-title">所需食材</h4>
                <div class="tut-materials">
                    <span v-for="m in dish.materials" :key="m" class="tut-material">{{ m }}</span>
                </div>
            </section>

            <!-- 烹饪步骤：竖向 el-steps -->
            <section>
                <h4 class="tut-section-title">烹饪步骤</h4>
                <el-steps class="tut-steps" direction="vertical" :active="dish.steps.length" process-status="finish">
                    <el-step v-for="(step, index) in dish.steps" :key="index" :title="`第 ${index + 1} 步`"
                        :description="step" />
                </el-steps>
            </section>

            <!-- 小贴士 -->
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

/* 食材清单：小方块 */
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

/* 步骤：把 el-steps 调成站点的奶油/墨绿配色 */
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
