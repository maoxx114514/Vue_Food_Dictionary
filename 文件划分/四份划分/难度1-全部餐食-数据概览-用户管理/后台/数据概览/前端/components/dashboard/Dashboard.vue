<!-- [文件说明] 数据概览页：加载统计数据，然后把统计卡片、口味柱状图和场景分布图组合起来。 -->

<template>
    <div class="page" v-loading="loading">
        <h2 class="page-title">数据概览</h2>

        <!-- 五张统计卡片 -->
        <StatCards :stats="stats" />

        <!-- 两张图表：左边是口味柱状图，右边是场景分布图 -->
        <div class="chart-grid">
            <FlavorBar :flavors="flavors" />
            <SceneChart :scenes="scenes" />
        </div>
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getDashboard } from '../../api/index.js'
import StatCards from './Stat_Cards.vue'
import FlavorBar from './Flavor_Bar.vue'
import SceneChart from './Scene_Chart.vue'

const loading = ref(false)

// 统计数据、口味分布和场景分布，后面分别交给三个子组件显示
const stats = ref({})
const flavors = ref([])
const scenes = ref([])

async function load() {
    loading.value = true
    try {
        const data = await getDashboard()
        stats.value = data.stats || {}
        flavors.value = data.flavorDistribution || []
        scenes.value = data.sceneDistribution || []
    } catch (err) {
        ElMessage.error(err?.message || '数据概览加载失败')
    } finally {
        loading.value = false
    }
}

onMounted(load)
</script>

<style scoped>
.chart-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
}

@media (max-width: 800px) {
    .chart-grid {
        grid-template-columns: 1fr;
    }
}
</style>
