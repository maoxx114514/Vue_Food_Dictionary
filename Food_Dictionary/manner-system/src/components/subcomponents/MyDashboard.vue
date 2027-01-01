<script setup>
// [文件说明] 后台数据概览页

import { ref, onMounted } from 'vue'
import { getDashboard } from '../../api/index.js'
// 加载状态
const loading = ref(false), stats = ref({}), flavors = ref([]), scenes = ref([]), latest = ref([])
// 加载当前页列表数据
async function load() { loading.value = true; try { const r = await getDashboard(); stats.value = r.stats || {}; flavors.value = r.flavorDistribution || []; scenes.value = r.sceneDistribution || []; latest.value = r.latestDishes || [] } finally { loading.value = false } }
// 页面初始化时加载数据
onMounted(load)
</script>
<template>
<div class="page" v-loading="loading">
  <h2>数据概览</h2>
  <div class="cards">
    <el-card><div class="num">{{ stats.dishTotal || 0 }}</div><div>菜品总数</div></el-card>
    <el-card><div class="num">{{ stats.onShelfCount || 0 }}</div><div>已上架菜品</div></el-card>
    <el-card><div class="num">{{ stats.flavorCount || 0 }}</div><div>口味数量</div></el-card>
    <el-card><div class="num">{{ stats.sceneCount || 0 }}</div><div>场景数量</div></el-card>
    <el-card><div class="num">{{ stats.appUserCount || 0 }}</div><div>前台用户</div></el-card>
    <el-card><div class="num">{{ stats.adminCount || 0 }}</div><div>管理员</div></el-card>
  </div>
  <div class="two">
    <el-card><template #header>口味分布</template><div v-for="x in flavors" :key="x.id" class="bar"><span>{{ x.name }}</span><el-progress :percentage="flavors.length ? Math.round(x.count / Math.max(1, stats.dishTotal) * 100) : 0" :show-text="false" /><b>{{ x.count }}</b></div></el-card>
    <el-card><template #header>场景分布</template><div v-for="x in scenes" :key="x.id" class="bar"><span>{{ x.name }}</span><el-progress :percentage="scenes.length ? Math.round(x.count / Math.max(1, stats.dishTotal) * 100) : 0" :show-text="false" /><b>{{ x.count }}</b></div></el-card>
  </div>
  <el-card><template #header>最新菜品</template>
    <el-table :data="latest"><el-table-column label="菜品"><template #default="{row}"><img :src="row.imageUrl" class="ico" />{{ row.name }}</template></el-table-column><el-table-column prop="kcal" label="热量"/><el-table-column label="状态"><template #default="{row}"><el-tag :type="row.isOnShelf?'success':'info'">{{ row.isOnShelf?'上架':'下架' }}</el-tag></template></el-table-column></el-table>
  </el-card>
</div>
</template>
<style scoped>
.page{display:flex;flex-direction:column;gap:18px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px}.num{font-size:28px;font-weight:700;color:var(--el-color-primary)}.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.bar{display:grid;grid-template-columns:64px 1fr 36px;gap:8px;align-items:center;margin:8px 0}.ico{width:24px;height:24px;vertical-align:middle;margin-right:8px}@media(max-width:800px){.two{grid-template-columns:1fr}}
</style>