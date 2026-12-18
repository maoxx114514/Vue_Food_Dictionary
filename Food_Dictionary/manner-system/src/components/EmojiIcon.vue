<script setup>
/* ===================================================================
   EmojiIcon.vue —— 本地 SVG 图标
   用法：<EmojiIcon name="🍗" :size="24" />
   name 传数据里的 emoji 字符串，显示的是 public/icons/emoji 下的本地 SVG，
   不依赖系统 emoji 字体（Win7 / 旧 Win10 也能正常显示彩色图标）。
   找不到对应 SVG 时显示默认的餐具盘图标。
   =================================================================== */
import { computed } from 'vue'
import { emojiIconSrc } from '../utils/emojiIcons.js'

const props = defineProps({
    name: { type: String, default: '' },
    size: { type: [Number, String], default: 24 }
})

const src = computed(() => emojiIconSrc(props.name))
const style = computed(() => {
    const v = typeof props.size === 'number' ? `${props.size}px` : props.size
    return { width: v, height: v }
})
</script>

<template>
    <img class="emoji-icon" :src="src" :style="style" alt="" aria-hidden="true" draggable="false" />
</template>

<style scoped>
.emoji-icon {
    display: inline-block;
    flex: none;
    object-fit: contain;
    vertical-align: middle;
    user-select: none;
}
</style>
