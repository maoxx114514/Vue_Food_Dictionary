<script setup>
/* ===================================================================
   MyDashboard.vue —— 数据概览
   数据来自 GET /api/admin/dashboard
   =================================================================== */
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getDashboard } from '../../api/index.js'
import { normalizeDish } from '../../utils/normalize.js'
import EmojiIcon from '../EmojiIcon.vue'

const loading = ref(false)
const dashboard = ref(null)

const stats = computed(() => {
    const s = dashboard.value?.stats || {}
    return [
        { label: '菜品总数', code: 'DISHES', value: s.dishTotal ?? 0, unit: '道', icon: 'Dish' },
        { label: '分类数量', code: 'CATEGORIES', value: s.categoryCount ?? 0, unit: '个', icon: 'CollectionTag' },
        { label: '已上架菜品', code: 'ONLINE', value: s.onShelfCount ?? 0, unit: '道', icon: 'Sell' },
        { label: '后台账号', code: 'ADMINS', value: s.adminCount ?? 0, unit: '个', icon: 'UserFilled' }
    ]
})

/* 每个分类下有多少道菜（一道菜可属于多个分类，所以百分比是“占菜品总数的比例”） */
const dist = computed(() => {
    const total = dashboard.value?.stats?.dishTotal || 0
    const list = dashboard.value?.categoryDistribution || []
    return list.map((c) => ({
        id: c.id,
        name: c.name,
        count: c.count,
        percent: total > 0 ? Math.min(100, Math.round((c.count / total) * 100)) : 0
    }))
})

const recent = computed(() => (dashboard.value?.latestDishes || []).map(normalizeDish))

async function load() {
    loading.value = true
    try {
        dashboard.value = await getDashboard()
    } catch (err) {
        ElMessage.error(err?.message || '加载数据概览失败')
    } finally {
        loading.value = false
    }
}

onMounted(load)
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">数据概览</h2>
                <div class="page-sub">DASHBOARD · MYSQL</div>
            </div>
            <div class="page-actions">
                <el-tag effect="plain" class="mono">DATA SOURCE: MYSQL</el-tag>
            </div>
        </div>

        <div v-loading="loading">

        <!-- 4 个统计卡片 -->
        <div class="stat-grid">
            <div v-for="s in stats" :key="s.code" class="stat-card">
                <div class="stat-top">
                    <span class="stat-label">{{ s.label }}</span>
                    <el-icon class="stat-icon">
                        <component :is="s.icon" />
                    </el-icon>
                </div>
                <div class="stat-value mono">
                    {{ s.value }}<span class="stat-unit">{{ s.unit }}</span>
                </div>
                <div class="stat-code mono">{{ s.code }}</div>
            </div>
        </div>

        <div class="dash-grid">
            <!-- 分类分布 -->
            <div class="panel">
                <div class="panel-head">
                    <span class="panel-title">分类分布</span>
                    <span class="panel-code mono">CATEGORY SHARE</span>
                </div>
                <div v-for="c in dist" :key="c.name" class="dist-row">
                    <span class="dist-name">{{ c.name }}</span>
                    <div class="dist-bar">
                        <el-progress :percentage="c.percent" :stroke-width="6" :show-text="false" />
                    </div>
                    <span class="dist-count mono">{{ c.count }}</span>
                </div>
            </div>

            <!-- 最新菜品 -->
            <div class="panel">
                <div class="panel-head">
                    <span class="panel-title">最新菜品</span>
                    <span class="panel-code mono">LATEST 6</span>
                </div>
                <el-table :data="recent" size="small">
                    <el-table-column label="菜品" min-width="150">
                        <template #default="{ row }">
                            <EmojiIcon class="cell-emoji" :name="row.emoji" :size="18" />{{ row.name }}
                        </template>
                    </el-table-column>
                    <el-table-column label="热量" width="90" align="right">
                        <template #default="{ row }">
                            <span class="mono">{{ row.kcal }}</span>
                        </template>
                    </el-table-column>
                    <el-table-column label="状态" width="90" align="center">
                        <template #default="{ row }">
                            <el-tag :type="row.status ? 'success' : 'info'" size="small" effect="plain">
                                {{ row.status ? '上架' : '下架' }}
                            </el-tag>
                        </template>
                    </el-table-column>
                </el-table>
            </div>
        </div>
        </div>
    </div>
</template>

<style scoped>
.stat-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
    margin-bottom: 14px;
}

/* 统计卡：左侧一条琥珀色竖条 */
.stat-card {
    position: relative;
    padding: 16px 18px;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-light);
    border-radius: 6px;
    overflow: hidden;
}

.stat-card::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 3px;
    background: var(--el-color-primary);
    opacity: .8;
}

.stat-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.stat-label {
    font-size: 14.5px;
    letter-spacing: .03em;
    color: var(--el-text-color-secondary);
}

.stat-icon {
    font-size: 20px;
    color: var(--el-color-primary);
    opacity: .9;
}

.stat-value {
    margin-top: 12px;
    font-size: 34px;
    font-weight: 700;
    line-height: 1;
    color: var(--el-text-color-primary);
}

.stat-unit {
    margin-left: 6px;
    font-size: 14px;
    font-weight: 400;
    color: var(--el-text-color-secondary);
}

.stat-code {
    margin-top: 10px;
    font-size: 11px;
    letter-spacing: .12em;
    color: #5B6871;
}

.dash-grid {
    display: grid;
    grid-template-columns: 1fr 1.35fr;
    gap: 14px;
}

.panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
}

.panel-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
}

.panel-code {
    font-size: 11px;
    letter-spacing: .1em;
    color: #6B7A84;
}

.dist-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 0;
}

.dist-name {
    width: 78px;
    font-size: 14.5px;
    color: var(--el-text-color-regular);
}

.dist-bar {
    flex: 1;
}

.dist-count {
    width: 28px;
    text-align: right;
    font-size: 13.5px;
    color: var(--el-text-color-secondary);
}

.cell-emoji {
    display: inline-block;
    margin-right: 6px;
    vertical-align: -4px;
}

@media (max-width: 1100px) {
    .stat-grid {
        grid-template-columns: repeat(2, 1fr);
    }

    .dash-grid {
        grid-template-columns: 1fr;
    }
}
</style>
