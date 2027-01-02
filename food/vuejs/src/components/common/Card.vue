<script setup>
// [文件说明] 菜品卡片组件：图片/图标、名称、口味场景及点赞收藏


import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useInteractionStore } from '../../stores/interaction.js'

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
    showActions: {
        type: Boolean,
        default: true
    }
})

// 组件事件
const emit = defineEmits(['click'])

// 点赞收藏状态实例
const interaction = useInteractionStore()
// 当前菜品是否已点赞
const liked = computed(() => interaction.isLiked(props.dish))
// 当前菜品是否已收藏
const favorited = computed(() => interaction.isFavorite(props.dish))

// 切换菜品点赞状态
async function toggleLike() {
    const result = await interaction.toggleLike(props.dish)
    if (!result.ok) {
        ElMessage.warning(result.message || '操作失败，请稍后重试')
        return
    }
    ElMessage.success(result.liked ? '已点赞' : '已取消点赞')
}

// 切换菜品收藏状态
async function toggleFavorite() {
    const result = await interaction.toggleFavorite(props.dish)
    if (!result.ok) {
        ElMessage.warning(result.message || '操作失败，请稍后重试')
        return
    }
    ElMessage.success(result.favorited ? '已收藏' : '已取消收藏')
}

// 场景标签的显示样式
const sceneStyle = (text) => {
    if (['减脂', '早餐', '下午茶'].includes(text)) {
        return { backgroundColor: '#E3EFD8', color: '#4B7A2F' }
    }
    if (['下饭', '夜宵', '午餐', '晚餐'].includes(text)) {
        return { backgroundColor: '#EEEFC6', color: '#6B742A' }
    }
    return { backgroundColor: '#FBE2DC', color: '#A8452F' }
}
</script>

<template>
    <el-card class="dish" :class="{ 'is-clickable': clickable }" shadow="never"
        :tabindex="clickable ? 0 : undefined" @click="clickable && emit('click')"
        @keydown.enter="clickable && emit('click')">
        <div class="dish-thumb">
            <div class="ph ph--dish">
                <img class="ph-emoji" :src="dish.imageUrl || dish.icon" :alt="dish.name" />
            </div>
            <span v-if="clickable" class="dish-hint">点击查看烹饪教学 →</span>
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
            <div v-if="showActions" class="dish-actions">
                <button type="button" class="action-btn like" :class="{ 'is-on': liked }" :aria-pressed="liked"
                    :title="liked ? '取消点赞' : '点赞'" @click.stop="toggleLike" @keydown.enter.stop>
                    <img class="action-icon" :src="'/icons/1f44d.svg'" alt="" />{{ liked ? '已赞' : '点赞' }}
                </button>
                <button type="button" class="action-btn fav" :class="{ 'is-on': favorited }" :aria-pressed="favorited"
                    :title="favorited ? '取消收藏' : '收藏'" @click.stop="toggleFavorite" @keydown.enter.stop>
                    <span class="action-icon">{{ favorited ? '★' : '☆' }}</span>{{ favorited ? '已收藏' : '收藏' }}
                </button>
            </div>
        </div>
    </el-card>
</template>

<style scoped>

.dish {
    --el-card-padding: 10px;
    --el-card-border-radius: 16px;
    --el-card-border-color: transparent;
    --el-card-bg-color: #fff;
    box-shadow: 0 6px 18px rgba(120, 95, 70, .06);
    animation: fade-up .35s ease both;
}

.dish.is-clickable {
    cursor: pointer;
    transition: transform .2s ease, box-shadow .2s ease;
}

.dish.is-clickable:hover {
    transform: translateY(-3px);
    box-shadow: 0 12px 26px rgba(120, 95, 70, .14);
}

.dish.is-clickable:focus-visible {
    outline: 2px solid #2F5D3A;
    outline-offset: 2px;
}

.dish-hint {
    position: absolute;
    right: 10px;
    bottom: 10px;
    padding: 4px 11px;
    border-radius: 999px;
    background: rgba(30, 27, 24, .82);
    color: #fff;
    font-size: 12px;
    line-height: 1.4;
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
    border-radius: 12px;
    background: #F3EBDF;
}

.dish-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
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
    background: #2F5D3A;
    color: #fff;
}

.tag {
    height: auto;
    padding: 3px 9px;
    border: 0;
    border-radius: 6px;
    font-size: 12.5px;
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
    font-size: 17px;
    font-weight: 600;
}

.dish-meta {
    display: flex;
    justify-content: space-between;
    font-size: 13.5px;
    color: #8C847A;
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
    height: 32px;
    padding: 0 6px;
    border: 1px solid #EFE5D8;
    border-radius: 999px;
    background: #FFFDF9;
    color: #6B5F52;
    font-family: inherit;
    font-size: 12.5px;
    line-height: 1;
    cursor: pointer;
    transition: background .15s ease, border-color .15s ease, color .15s ease;
}

.action-btn:hover {
    border-color: #D9B98C;
    background: #FFF8EF;
    color: #241F1A;
}

.action-btn:focus-visible {
    outline: 2px solid #2F5D3A;
    outline-offset: 1px;
}

.action-icon { width: 14px; height: 14px; }

.action-btn.like.is-on {
    border-color: #D9B98C;
    background: #F3E4CB;
    color: #7A5A2E;
}

.action-btn.fav.is-on {
    border-color: #E6B8AB;
    background: #FBE2DC;
    color: #A8452F;
}
</style>
