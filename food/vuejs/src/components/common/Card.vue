<!-- [文件说明] 菜品卡片组件：图片/图标、名称、口味场景及点赞收藏 -->

<template>
    <el-card class="dish" :class="{ 'is-clickable': clickable }" shadow="never"
        :tabindex="clickable ? 0 : undefined" @click="clickable && emit('click')"
        @keydown.enter="clickable && emit('click')">
        <div class="dish-thumb">
            <div class="ph ph--dish">
                <img class="ph-emoji" :src="dish.imageUrl || dish.icon" :alt="dish.name" />
            </div>
            <span v-if="clickable" class="dish-hint">{{ hint }}</span>
        </div>
        <div class="dish-body">
            <div class="dish-tags">
                <el-tag v-if="dish.flavor" class="tag tag--flavor" disable-transitions>{{ dish.flavor }}</el-tag>
                <el-tag v-for="t in dish.scenes" :key="t" class="tag" :style="sceneStyle(t)"
                    disable-transitions>{{ t }}</el-tag>
            </div>
            <h3>{{ dish.name }}</h3>
            <div class="dish-meta">
                <span>热量 {{ dish.kcal }}kcal</span>
                <span>{{ dish.time }}</span>
            </div>
            <!-- 卡片底部操作区：默认是点赞收藏，也允许外部补充自己的操作按钮 -->
            <div v-if="showActions || $slots.actions" class="dish-actions">
                <template v-if="showActions">
                    <button type="button" class="action-btn like" :class="{ 'is-on': liked }" :aria-pressed="liked"
                        :title="liked ? '取消点赞' : '点赞'" @click.stop="toggleLike" @keydown.enter.stop>
                        <img class="action-icon" :src="'/icons/1f44d.svg'" alt="" />{{ liked ? '已赞' : '点赞' }}
                    </button>
                    <button type="button" class="action-btn fav" :class="{ 'is-on': favorited }" :aria-pressed="favorited"
                        :title="favorited ? '取消收藏' : '收藏'" @click.stop="toggleFavorite" @keydown.enter.stop>
                        <span class="action-icon">{{ favorited ? '★' : '☆' }}</span>{{ favorited ? '已收藏' : '收藏' }}
                    </button>
                </template>
                <slot name="actions" />
            </div>
        </div>
    </el-card>
</template>

<script setup>
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useActionStore } from '../../store/action.js'

// 组件属性
const props = defineProps({
    dish: {
        type: Object,
        required: true
    },
    clickable: {
        type: Boolean,
        default: false
    },
    // 可点击卡片右下角显示的提示文字；默认是查看烹饪教学
    hint: {
        type: String,
        default: '点击查看烹饪教学 →'
    },
    showActions: {
        type: Boolean,
        default: true
    }
})

// 组件事件
const emit = defineEmits(['click'])

// 点赞收藏状态实例
const action = useActionStore()
// 当前菜品是否已点赞
const liked = computed(() => action.isLiked(props.dish))
// 当前菜品是否已收藏
const favorited = computed(() => action.isFavorite(props.dish))

// 切换菜品点赞状态
async function toggleLike() {
    const result = await action.toggleLike(props.dish)
    if (!result.ok) {
        ElMessage.warning(result.message || '操作失败，请稍后重试')
        return
    }
    ElMessage.success(result.liked ? '已点赞' : '已取消点赞')
}

// 切换菜品收藏状态
async function toggleFavorite() {
    const result = await action.toggleFavorite(props.dish)
    if (!result.ok) {
        ElMessage.warning(result.message || '操作失败，请稍后重试')
        return
    }
    ElMessage.success(result.favorited ? '已收藏' : '已取消收藏')
}

// 场景标签的显示样式
const sceneStyle = (text) => {
    if (['减脂', '早餐', '下午茶'].includes(text)) {
        return { backgroundColor: '#E1F6FF', color: '#1C65BC' }
    }
    if (['下饭', '夜宵', '午餐', '晚餐'].includes(text)) {
        return { backgroundColor: '#FFF2B8', color: '#7A5A00' }
    }
    return { backgroundColor: '#FFE4DD', color: '#B4483E' }
}
</script>

<style scoped>

.dish {
    --el-card-padding: 10px;
    --el-card-border-radius: 12px;
    --el-card-border-color: rgba(22, 54, 95, .16);
    --el-card-bg-color: var(--arc-paper);
    position: relative;
    overflow: hidden;
    border: 1px solid rgba(22, 54, 95, .16);
    background-color: var(--arc-paper);
    background-image:
        radial-gradient(rgba(22, 54, 95, .035) 1px, transparent 1px),
        linear-gradient(180deg, rgba(255, 255, 255, .65), rgba(255, 255, 255, .1));
    background-size: 14px 14px, 100% 100%;
    box-shadow: 5px 6px 0 var(--arc-shadow), 0 14px 26px rgba(30, 98, 164, .10);
    animation: fade-up .35s ease both;
}

.dish::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    z-index: 3;
    width: 68px;
    height: 5px;
    border-radius: 0 0 4px 0;
    background: linear-gradient(90deg, var(--arc-sky), var(--arc-blue));
}

.dish.is-clickable {
    cursor: pointer;
    transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
}

.dish.is-clickable:hover {
    border-color: var(--arc-line-strong);
    transform: translate(-2px, -3px);
    box-shadow: 8px 9px 0 var(--arc-shadow), 0 20px 34px rgba(30, 98, 164, .16);
}

.dish.is-clickable:focus-visible {
    outline: 2px solid var(--arc-blue);
    outline-offset: 2px;
}

.dish-hint {
    position: absolute;
    right: 10px;
    bottom: 10px;
    padding: 4px 11px;
    border: 1px solid rgba(255, 255, 255, .32);
    border-radius: 6px;
    background: linear-gradient(135deg, rgba(20, 54, 95, .95), rgba(47, 127, 255, .95));
    color: #fff;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.4;
    box-shadow: 2px 2px 0 rgba(9, 36, 72, .18);
    opacity: 0;
    transition: opacity .2s ease;
    pointer-events: none;
}

.dish.is-clickable:hover .dish-hint,
.dish.is-clickable:focus-visible .dish-hint {
    opacity: 1;
}

@media (hover: none) {
    .dish.is-clickable .dish-hint {
        opacity: 1;
    }
}

@keyframes fade-up {
    from {
        opacity: 0;
        transform: translateY(8px);
    }

    to {
        opacity: 1;
        transform: none;
    }
}

.dish-thumb {
    position: relative;
    aspect-ratio: 287 / 182;
    overflow: hidden;
    border: 1px solid rgba(155, 216, 255, .55);
    border-radius: 8px;
    background: linear-gradient(140deg, #EFFAFF, #DDF3FF);
}

.dish-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.dish.is-clickable .dish-thumb::after {
    content: '↗';
    position: absolute;
    top: 9px;
    right: 9px;
    z-index: 2;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 1px solid rgba(255, 255, 255, .42);
    border-radius: 8px 8px 8px 2px;
    background: linear-gradient(135deg, rgba(20, 54, 95, .92), rgba(47, 127, 255, .94));
    color: #fff;
    font-size: 16px;
    font-weight: 800;
    line-height: 1;
    box-shadow: 2px 2px 0 rgba(9, 36, 72, .20);
    transition: transform .2s ease, background .2s ease;
    pointer-events: none;
}

.dish.is-clickable:hover .dish-thumb::after,
.dish.is-clickable:focus-visible .dish-thumb::after {
    background: linear-gradient(135deg, var(--arc-blue), var(--arc-sky));
    transform: rotate(8deg) scale(1.05);
}

.dish-body {
    padding: 12px 6px 6px;
}

.dish-tags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 9px;
}

.tag--flavor {
    border: 0;
    background: linear-gradient(135deg, var(--arc-sky), var(--arc-blue));
    color: #fff;
    font-weight: 700;
    box-shadow: 2px 2px 0 rgba(17, 59, 112, .16);
}

.tag {
    height: auto;
    padding: 3px 9px;
    border: 0;
    border-radius: 6px;
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1.35;
}

.badge {
    margin-left: auto;
    height: auto;
    padding: 3px 9px;
    border: 0;
    border-radius: 6px;
    font-size: 12.5px;
    line-height: 1.35;
}

.dish-body h3 {
    margin: 0 0 10px;
    color: var(--arc-ink);
    font-size: 17px;
    font-weight: 800;
    letter-spacing: .2px;
}

.dish-meta {
    display: flex;
    justify-content: space-between;
    font-size: 13.5px;
    color: var(--arc-muted);
    font-weight: 500;
}

.dish-actions {
    display: flex;
    gap: 8px;
    margin-top: 10px;
}

.action-btn {
    display: inline-flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 34px;
    padding: 0 6px;
    border: 1px solid var(--arc-line);
    border-radius: 8px;
    background: var(--arc-paper);
    color: #2D5D90;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1;
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .06);
    cursor: pointer;
    transition: background .15s ease, border-color .15s ease, color .15s ease,
        box-shadow .15s ease, transform .15s ease;
}

.action-btn:hover {
    border-color: #69B9FF;
    background: #EEF9FF;
    color: var(--arc-ink);
}

.action-btn:focus-visible {
    outline: 2px solid var(--arc-blue);
    outline-offset: 1px;
}

.action-icon { width: 14px; height: 14px; }

.action-btn.like.is-on {
    border-color: #E8BF35;
    background: #FFF2B8;
    color: #6F5100;
    box-shadow: 2px 2px 0 rgba(160, 116, 0, .14);
}

.action-btn.fav.is-on {
    border-color: #69B9FF;
    background: #E3F6FF;
    color: #1A62BB;
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .12);
}
</style>
