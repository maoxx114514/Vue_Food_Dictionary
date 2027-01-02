<!-- [文件说明] 烹饪教学弹窗组件：以食谱档案卡的形式展示菜品、食材、步骤和小贴士 -->

<template>
    <el-dialog v-model="visible" width="820px" top="4vh" class="tutorial-dialog" append-to-body>
        <template #header>
            <div v-if="dish" class="tut-head">
                <div class="tut-emoji">
                    <img :src="dish.imageUrl || dish.icon" :alt="dish.name" />
                    <span class="tut-photo-tape" aria-hidden="true">RECIPE</span>
                </div>
                <div class="tut-heading">
                    <span class="tut-kicker">RECIPE FILE / 烹饪档案</span>
                    <div class="tut-name">{{ dish.name }}</div>
                    <div class="tut-meta">{{ meta }}</div>
                </div>
            </div>
        </template>

        <div v-if="dish" class="tut-body">
            <div class="tut-overview">
                <div class="tut-tags">
                    <span v-if="dish.flavor" class="tut-tag tut-tag--flavor">{{ dish.flavor }}</span>
                    <span v-for="s in dish.scenes" :key="'s-' + s" class="tut-tag">{{ s }}</span>
                </div>
                <span class="tut-summary">
                    {{ (dish.materials || []).length }} 种食材 · {{ (dish.steps || []).length }} 步
                </span>
            </div>

            <section class="tut-section">
                <div class="tut-section-head">
                    <h4 class="tut-section-title">所需食材</h4>
                    <span class="tut-section-note">INGREDIENTS</span>
                </div>
                <div v-if="dish.materials && dish.materials.length" class="tut-materials">
                    <span v-for="(m, index) in dish.materials" :key="index" class="tut-material">{{ materialLabel(m) }}</span>
                </div>
                <p v-else class="tut-empty">暂无食材</p>
            </section>

            <section class="tut-section">
                <div class="tut-section-head">
                    <h4 class="tut-section-title">烹饪步骤</h4>
                    <span class="tut-section-note">COOKING STEPS</span>
                </div>
                <ol v-if="dish.steps && dish.steps.length" class="tut-steps">
                    <li v-for="(step, index) in dish.steps" :key="index" class="tut-step">
                        <span class="tut-step-no">{{ String(index + 1).padStart(2, '0') }}</span>
                        <div class="tut-step-body">
                            <span class="tut-step-label">STEP {{ index + 1 }}</span>
                            <p>{{ step }}</p>
                        </div>
                    </li>
                </ol>
                <p v-else class="tut-empty">暂无步骤</p>
            </section>

            <section v-if="dish.tips && dish.tips.length" class="tut-section">
                <div class="tut-section-head">
                    <h4 class="tut-section-title">小贴士</h4>
                    <span class="tut-section-note">COOK'S NOTE</span>
                </div>
                <ul class="tut-tips">
                    <li v-for="(tip, index) in dish.tips" :key="index">
                        <img class="tut-tip-icon" :src="'/icons/1f4a1.svg'" alt="" />
                        <span>{{ tip }}</span>
                    </li>
                </ul>
            </section>
        </div>

        <template #footer>
            <div class="tut-footer">
                <span class="tut-footer-note">照着步骤做，认真吃饭。</span>
                <el-button class="tut-close-btn" type="primary" round @click="visible = false">学会了，关闭</el-button>
            </div>
        </template>
    </el-dialog>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useActionStore } from '../../store/action.js'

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
const action = useActionStore()

// 监听状态变化并刷新数据
watch(
    () => (visible.value && props.dish ? `${props.dish.id || ''}:${props.dish.name || ''}` : ''),
    (key) => {
        if (key && props.dish) action.addHistory(props.dish)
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
function materialLabel(m) {
    if (m && typeof m === 'object') return [m.name, m.amount].filter(Boolean).join(' ')
    return String(m ?? '')
}
</script>

<style scoped>
/* ===== 弹窗外壳：把 Element Plus 的已传送对话框改成蓝白档案卡 ===== */
:global(.el-dialog.tutorial-dialog) {
    max-width: min(94vw, 820px);
    border: 1px solid rgba(22, 54, 95, .18);
    border-radius: 18px;
    background-color: var(--arc-paper);
    background-image:
        radial-gradient(rgba(22, 54, 95, .035) 1px, transparent 1px),
        linear-gradient(180deg, rgba(255, 255, 255, .65), rgba(255, 255, 255, .1));
    background-size: 14px 14px, 100% 100%;
    box-shadow: 9px 9px 0 rgba(25, 83, 145, .18), 0 30px 64px rgba(30, 98, 164, .26);
}

:global(.el-dialog.tutorial-dialog .el-dialog__header) {
    padding: 0;
    margin: 0;
    border-bottom: 0;
    background:
        radial-gradient(circle at 1px 1px, rgba(255, 255, 255, .26) 1px, transparent 1.6px) 0 0 / 16px 16px,
        repeating-linear-gradient(135deg, rgba(255, 255, 255, .15) 0 9px, transparent 9px 28px),
        linear-gradient(135deg, #1D5FD0 0%, #2F7FFF 52%, #5CDDFF 100%);
}

:global(.el-dialog.tutorial-dialog .el-dialog__headerbtn) {
    top: 12px;
    right: 12px;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: rgba(255, 255, 255, .18);
}

:global(.el-dialog.tutorial-dialog .el-dialog__headerbtn:hover) {
    background: rgba(255, 255, 255, .32);
}

:global(.el-dialog.tutorial-dialog .el-dialog__headerbtn .el-dialog__close) {
    color: #fff;
    font-size: 18px;
}

:global(.el-dialog.tutorial-dialog .el-dialog__body) {
    padding: 20px 26px 18px;
    color: var(--arc-text-regular);
}

:global(.el-dialog.tutorial-dialog .el-dialog__footer) {
    padding: 0 26px 20px;
}

.tut-head {
    position: relative;
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 26px 30px 24px;
    color: #fff;
}

.tut-emoji {
    position: relative;
    flex: none;
    width: 116px;
    height: 98px;
    padding: 6px;
    border: 1px solid rgba(22, 54, 95, .12);
    border-radius: 6px;
    background: #fff;
    box-shadow: 5px 5px 0 rgba(22, 54, 95, .2);
    transform: rotate(-2deg);
}

.tut-emoji img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 2px;
}

.tut-photo-tape {
    position: absolute;
    top: -11px;
    left: 50%;
    padding: 3px 10px;
    background: var(--arc-yellow);
    color: var(--arc-ink);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.3px;
    line-height: 1.3;
    transform: translateX(-50%) rotate(2deg);
    box-shadow: 2px 2px 0 rgba(22, 54, 95, .16);
    white-space: nowrap;
}

.tut-heading {
    min-width: 0;
    padding-right: 34px;
}

.tut-kicker {
    display: inline-block;
    margin-bottom: 8px;
    padding: 4px 10px;
    border-radius: 4px;
    background: rgba(10, 45, 100, .24);
    color: #fff;
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 1.5px;
    line-height: 1.4;
    transform: skewX(-7deg);
    box-shadow: 2px 2px 0 rgba(255, 224, 102, .5);
}

.tut-name {
    color: #fff;
    font-size: 30px;
    font-weight: 900;
    line-height: 1.2;
    letter-spacing: .3px;
    text-shadow: 2px 2px 0 rgba(11, 49, 100, .22);
    overflow-wrap: anywhere;
}

.tut-meta {
    margin-top: 7px;
    color: rgba(255, 255, 255, .86);
    font-size: 13px;
    line-height: 1.5;
}

.tut-body {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.tut-overview {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
}

.tut-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.tut-tag {
    display: inline-flex;
    align-items: center;
    padding: 4px 10px;
    border: 1px solid var(--arc-line-strong);
    border-radius: 5px;
    background: #fff;
    color: var(--arc-text-regular);
    font-size: 12px;
    font-weight: 700;
    line-height: 1.3;
}

.tut-tag--flavor {
    border-color: var(--arc-blue);
    background: var(--arc-blue);
    color: #fff;
    box-shadow: 2px 2px 0 rgba(17, 59, 112, .18);
}

.tut-summary {
    padding: 4px 10px;
    border: 1px dashed var(--arc-line-strong);
    border-radius: 4px;
    background: #F7FDFF;
    color: var(--arc-muted);
    font-size: 11.5px;
    font-weight: 700;
    line-height: 1.4;
}

.tut-section {
    position: relative;
    padding: 14px 16px 16px;
    border: 1px solid var(--arc-line);
    border-radius: 12px;
    background: linear-gradient(180deg, rgba(255, 255, 255, .88), rgba(247, 252, 255, .72));
    box-shadow: 3px 3px 0 rgba(25, 83, 145, .06);
}

.tut-section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 11px;
}

.tut-section-title {
    margin: 0;
    padding-left: 10px;
    border-left: 4px solid var(--arc-blue);
    color: var(--arc-ink);
    font-size: 16px;
    font-weight: 900;
    line-height: 1.25;
}

.tut-section-note {
    color: var(--arc-blue);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.2px;
    white-space: nowrap;
}

.tut-materials {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.tut-material {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 6px 11px;
    border: 1px solid var(--arc-line);
    border-radius: 8px;
    background: #F5FCFF;
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .06);
    color: var(--arc-text-regular);
    font-size: 13px;
    line-height: 1.4;
}

.tut-material::before {
    content: '';
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--arc-blue);
    box-shadow: 1px 1px 0 rgba(25, 83, 145, .18);
}

.tut-steps {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.tut-step {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 11px 12px;
    border: 1px solid var(--arc-line);
    border-left: 4px solid var(--arc-blue);
    border-radius: 10px;
    background: #fff;
    box-shadow: 3px 3px 0 rgba(25, 83, 145, .07);
}

.tut-step-no {
    display: grid;
    place-items: center;
    flex: none;
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background: linear-gradient(135deg, var(--arc-sky), var(--arc-blue));
    color: #fff;
    font-size: 14px;
    font-weight: 900;
    line-height: 1;
    box-shadow: 2px 2px 0 rgba(17, 59, 112, .18);
}

.tut-step-body {
    min-width: 0;
    padding-top: 1px;
}

.tut-step-label {
    display: block;
    margin-bottom: 3px;
    color: var(--arc-blue);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.4px;
    line-height: 1.2;
}

.tut-step-body p {
    margin: 0;
    color: var(--arc-text-regular);
    font-size: 14px;
    line-height: 1.75;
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
    display: flex;
    align-items: flex-start;
    gap: 9px;
    padding: 9px 12px;
    border: 1px solid #F0DFA0;
    border-radius: 9px;
    background: #FFF8D8;
    box-shadow: 2px 2px 0 rgba(160, 125, 22, .10);
    color: #6B5200;
    font-size: 13.5px;
    line-height: 1.6;
}

.tut-tip-icon {
    flex: none;
    width: 18px;
    height: 18px;
    margin-top: 1px;
}

.tut-empty {
    margin: 0;
    color: var(--arc-muted);
    font-size: 13px;
}

.tut-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-top: 14px;
    border-top: 1px dashed var(--arc-line-strong);
}

.tut-footer-note {
    color: var(--arc-muted);
    font-size: 12px;
    letter-spacing: .3px;
}

.tut-close-btn {
    min-width: 136px;
    font-weight: 800;
    letter-spacing: 1px;
    box-shadow: 3px 3px 0 rgba(17, 59, 112, .2);
}

@media (max-width: 600px) {
    :global(.el-dialog.tutorial-dialog .el-dialog__body) {
        padding: 16px 16px 14px;
    }

    :global(.el-dialog.tutorial-dialog .el-dialog__footer) {
        padding: 0 16px 16px;
    }

    .tut-head {
        gap: 14px;
        padding: 22px 18px 20px;
    }

    .tut-emoji {
        width: 88px;
        height: 80px;
        padding: 5px;
    }

    .tut-heading {
        padding-right: 30px;
    }

    .tut-kicker {
        margin-bottom: 6px;
        padding: 3px 8px;
        font-size: 9px;
        letter-spacing: 1.1px;
    }

    .tut-name {
        font-size: 24px;
    }

    .tut-meta {
        margin-top: 5px;
        font-size: 12px;
    }

    .tut-section {
        padding: 12px 12px 13px;
        border-radius: 10px;
    }

    .tut-section-title {
        font-size: 14.5px;
    }

    .tut-step {
        gap: 10px;
        padding: 10px;
    }

    .tut-step-no {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        font-size: 13px;
    }

    .tut-step-body p {
        font-size: 13.5px;
    }

    .tut-footer {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
    }

    .tut-footer-note {
        text-align: center;
    }

    .tut-close-btn {
        width: 100%;
    }
}

@media (max-width: 380px) {
    :global(.el-dialog.tutorial-dialog .el-dialog__headerbtn) {
        top: 8px;
        right: 8px;
        width: 30px;
        height: 30px;
    }

    .tut-head {
        gap: 12px;
        padding: 20px 14px 18px;
    }

    .tut-emoji {
        width: 76px;
        height: 70px;
    }

    .tut-heading {
        padding-right: 26px;
    }

    .tut-name {
        font-size: 22px;
    }
}
</style>
