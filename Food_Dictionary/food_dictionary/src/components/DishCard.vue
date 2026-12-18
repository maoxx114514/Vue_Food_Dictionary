<script setup>
/* ===================================================================
   DishCard.vue —— 菜品卡片（首页和“全部餐食”共用）
   只需传入一条菜品数据 dish，卡片长什么样都在这里统一维护。
   =================================================================== */
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useInteractionStore } from '../stores/interaction.js'
import { useSettingsStore } from '../stores/settings.js'
import EmojiIcon from './EmojiIcon.vue'

const props = defineProps({
    dish: {
        type: Object,
        required: true
    },
    // 是否可点击：传入 true 时点击卡片会 emit('click')（打开烹饪教学）
    clickable: {
        type: Boolean,
        default: false
    },
    // 是否显示点赞 / 收藏按钮（未审核通过的食谱不能互动，隐藏按钮）
    showActions: {
        type: Boolean,
        default: true
    }
})

const emit = defineEmits(['click'])

/* 点赞 / 收藏：状态由 interaction store 调用后端存储（需要登录） */
const interaction = useInteractionStore()
const settings = useSettingsStore()
const liked = computed(() => interaction.isLiked(props.dish))
const favorited = computed(() => interaction.isFavorite(props.dish))

async function toggleLike() {
    const result = await interaction.toggleLike(props.dish)
    if (!result.ok) {
        ElMessage.warning(result.message || '操作失败，请稍后重试')
        return
    }
    ElMessage.success(result.liked ? '已点赞' : '已取消点赞')
}

async function toggleFavorite() {
    const result = await interaction.toggleFavorite(props.dish)
    if (!result.ok) {
        ElMessage.warning(result.message || '操作失败，请稍后重试')
        return
    }
    ElMessage.success(result.favorited ? '已收藏' : '已取消收藏')
}

/* 标签配色：轻食类 → 绿，蛋白/家常类 → 黄，其它 → 红
   el-tag 自带的类型只有几种固定颜色，这里用行内样式保留原来的三种配色 */
const tagStyle = (text) => {
    if (['减脂', '低卡', '低脂', '高纤维'].includes(text)) {
        return { backgroundColor: '#E3EFD8', color: '#4B7A2F' }
    }
    if (['高蛋白', '家常', '暖胃', '微甜', '奶香'].includes(text)) {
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
            <img v-if="dish.image" :src="dish.image" :alt="dish.name" />
            <div v-else class="ph ph--dish">
                <EmojiIcon class="ph-emoji" :name="dish.emoji" :size="52" />
            </div>
            <span v-if="clickable" class="dish-hint">点击查看烹饪教学 →</span>
        </div>
        <div class="dish-body">
            <div class="dish-tags">
                <el-tag v-for="t in dish.tags" :key="t" class="tag" :style="tagStyle(t)"
                    disable-transitions>{{ t }}</el-tag>
                <el-tag class="badge" :style="{ backgroundColor: '#F9E6CC', color: '#A8712B' }"
                    disable-transitions>{{ dish.badge }}</el-tag>
            </div>
            <h3>{{ dish.name }}</h3>
            <div class="dish-meta">
                <span v-if="settings.showKcal">热量 {{ dish.kcal }}kcal</span>
                <span>{{ dish.time }}</span>
            </div>
            <div v-if="showActions" class="dish-actions">
                <button type="button" class="action-btn like" :class="{ 'is-on': liked }" :aria-pressed="liked"
                    :title="liked ? '取消点赞' : '点赞'" @click.stop="toggleLike" @keydown.enter.stop>
                    <EmojiIcon class="action-icon" name="👍" :size="14" />{{ liked ? '已赞' : '点赞' }}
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
/* 菜品卡片用 el-card：覆盖它的 CSS 变量，保持 10px 内边距 + 16px 圆角 */
.dish {
    --el-card-padding: 10px;
    --el-card-border-radius: 16px;
    --el-card-border-color: transparent;
    --el-card-bg-color: #fff;
    box-shadow: 0 6px 18px rgba(120, 95, 70, .06);
    animation: fade-up .35s ease both;
}

/* 可点击（全部餐食页）：悬浮上浮 + 显示“点击查看烹饪教学”提示 */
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

/* 触屏设备没有 hover，提示常显 */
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
    align-items: center;
    gap: 6px;
    margin-bottom: 9px;
}

/* el-tag 负责「标签」这个组件的外观，配色由行内样式传入 */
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

/* 点赞 / 收藏按钮：奶油底描边的小胶囊 */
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

.action-icon {
    display: inline-flex;
}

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
