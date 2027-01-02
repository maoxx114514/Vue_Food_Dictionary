<!-- [文件说明] 首页菜品列表：加载、错误、空状态和菜品卡片 -->

<template>
    <div class="dishes">
        <div v-if="error" class="load-error">
            <span>{{ error }}</span>
            <el-button type="primary" round @click="emit('reload')">重新加载</el-button>
        </div>

        <div v-if="!error && dishes.length" class="dish-grid">
            <Card v-for="d in dishes" :key="d.id || d.name" :dish="d" clickable @click="emit('select', d)" />
        </div>

        <el-empty v-else-if="!error && !loading" :image-size="80" description="这个口味下还没有菜品哦～" />
    </div>
</template>

<script setup>
import Card from '../common/Card.vue'

defineProps({
    // 当前口味下的菜品
    dishes: { type: Array, default: () => [] },
    // 是否正在加载
    loading: Boolean,
    // 加载失败信息
    error: { type: String, default: '' }
})

const emit = defineEmits(['select', 'reload'])
</script>

<style scoped>
.dish-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 18px;
}

@media (max-width: 1080px) {
    .dish-grid {
        grid-template-columns: repeat(2, 1fr);
    }
}

@media (max-width: 820px) {
    .dish-grid {
        gap: 12px;
    }
}

@media (max-width: 520px) {
    .dish-grid {
        grid-template-columns: 1fr;
    }
}
</style>
