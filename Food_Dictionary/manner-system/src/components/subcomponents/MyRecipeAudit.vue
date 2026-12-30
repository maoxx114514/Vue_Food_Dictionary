<script setup>
/* ===================================================================
   MyRecipeAudit.vue —— 食谱审核
   前台用户「上传食谱」提交的内容会进入这里等待审核：
   - 待审核 → 通过 / 驳回（驳回需要填写原因）
   - 通过后写入菜品库并上架前台
   - 待审核 / 已驳回 / 已通过但对应菜品已被删除的记录可以删除；
     已通过且菜品仍在的提交需先在「菜品管理」删除对应菜品，再回来删除审核记录
   - 数据来自后端 /api/admin/recipes 接口（recipe_submission 表）
   =================================================================== */
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
    approveAdminRecipe,
    deleteAdminRecipe,
    getAdminRecipes,
    getAdminRecipe,
    rejectAdminRecipe
} from '../../api/index.js'
import { normalizeSubmission } from '../../utils/normalize.js'
import { canWrite } from '../../utils/adminAuth.js'
import EmojiIcon from '../EmojiIcon.vue'

const router = useRouter()
const rows = ref([])
const total = ref(0)
const stats = ref({ pending: 0, approved: 0, rejected: 0 })
const loading = ref(false)
const actionLoadingId = ref(null)
const writable = computed(() => canWrite())

/* -------------------- 查询条件 + 分页 -------------------- */
const keyword = ref('')
const filterStatus = ref('')
const page = ref(1)
const pageSize = 8

const statusLabel = (status) => {
    const map = { pending: '待审核', approved: '已通过', rejected: '已驳回' }
    return map[status] || status
}
const statusTagType = (status) => {
    const map = { pending: 'warning', approved: 'success', rejected: 'danger' }
    return map[status] || 'info'
}
const spicyLabel = (n) => ['不辣', '微辣', '中辣', '特辣'][n] || '不辣'

const pendingCount = computed(() => Number(stats.value.pending || 0))
const approvedCount = computed(() => Number(stats.value.approved || 0))
const rejectedCount = computed(() => Number(stats.value.rejected || 0))

const DELETE_BLOCKED_HINT = '该食谱已审核通过并生成了菜品，请先在「菜品管理」删除对应菜品，再回来删除审核记录'
const canDelete = (row) => !!row && (row.status !== 'approved' || !row.approvedDishId)

const datePart = (value) => (value ? String(value).slice(0, 10) : '—')
const timePart = (value) => (value ? String(value).slice(11, 16) : '')

async function load() {
    loading.value = true
    try {
        const data = await getAdminRecipes({
            status: filterStatus.value || undefined,
            keyword: keyword.value.trim() || undefined,
            page: page.value,
            pageSize
        })
        rows.value = (data.items || []).map(normalizeSubmission)
        total.value = Number(data.total || 0)
        stats.value = data.stats || stats.value
        if (page.value > 1 && !rows.value.length && total.value > 0) {
            page.value -= 1
            await load()
        }
    } catch (err) {
        ElMessage.error(err?.message || '加载食谱提交失败')
    } finally {
        loading.value = false
    }
}

let searchTimer
watch(keyword, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
        page.value = 1
        load()
    }, 300)
})
watch(filterStatus, () => {
    page.value = 1
    load()
})

function resetFilter() {
    if (!keyword.value && !filterStatus.value) return
    keyword.value = ''
    filterStatus.value = ''
}

/* -------------------- 查看详情 -------------------- */
const detailVisible = ref(false)
const activeRow = ref(null)

async function openDetail(row) {
    if (!row) return
    activeRow.value = row
    detailVisible.value = true
    try {
        const data = await getAdminRecipe(row.id)
        const item = normalizeSubmission(data)
        if (item) {
            activeRow.value = item
            rows.value = rows.value.map((r) => (r.id === row.id ? { ...r, ...item } : r))
        }
    } catch (err) {
        ElMessage.error(err?.message || '加载详情失败')
    }
}

/* -------------------- 通过 / 驳回 -------------------- */
async function approve(row) {
    if (!row || row.status !== 'pending') return
    if (!writable.value) {
        ElMessage.warning('当前账号没有审核权限')
        return
    }
    try {
        await ElMessageBox.confirm(
            `确定通过「${row.name}」的审核吗？通过后会自动写入菜品库并上架，前台即可看到这道菜。`,
            '通过审核',
            { type: 'success', confirmButtonText: '通过', cancelButtonText: '取消' }
        )
        actionLoadingId.value = row.id
        await approveAdminRecipe(row.id)
        if (detailVisible.value) detailVisible.value = false
        ElMessage.success(`「${row.name}」已通过审核并写入菜品库`)
        await load()
    } catch (err) {
        if (err !== 'cancel' && err !== 'close') {
            const message = err?.message || '通过审核失败'
            /* 食谱引用了还没通过审核的自定义字典选项：给出提示并提供跳转 */
            if (message.includes('字典')) {
                try {
                    await ElMessageBox.confirm(
                        `${message}\n是否现在前往「字典管理」审核通过对应选项？`,
                        '需要先通过字典审核',
                        { type: 'warning', confirmButtonText: '去字典管理', cancelButtonText: '取消' }
                    )
                    router.push('/home/dictionary')
                } catch {
                    /* 用户取消跳转 */
                }
            } else {
                ElMessage.error(message)
            }
        }
    } finally {
        actionLoadingId.value = null
    }
}

async function reject(row) {
    if (!row || row.status !== 'pending') return
    if (!writable.value) {
        ElMessage.warning('当前账号没有审核权限')
        return
    }
    let value
    try {
        const res = await ElMessageBox.prompt(
            '请填写驳回原因，提交人可以在前台「个人中心 → 我的食谱」里看到。',
            '驳回审核',
            {
                inputPlaceholder: '例如：分类选择不合适，请调整后重新提交',
                inputValidator: (val) => (val && val.trim() ? true : '驳回原因不能为空'),
                confirmButtonText: '驳回',
                cancelButtonText: '取消',
                type: 'warning'
            }
        )
        value = res.value
    } catch (err) {
        return
    }
    try {
        actionLoadingId.value = row.id
        await rejectAdminRecipe(row.id, value.trim())
        if (detailVisible.value) detailVisible.value = false
        ElMessage.success(`「${row.name}」已驳回`)
        await load()
    } catch (err) {
        ElMessage.error(err?.message || '驳回失败')
    } finally {
        actionLoadingId.value = null
    }
}

async function remove(row) {
    if (!row) return
    if (!writable.value) {
        ElMessage.warning('当前账号没有审核权限')
        return
    }
    if (!canDelete(row)) {
        ElMessage.warning(DELETE_BLOCKED_HINT)
        return
    }
    try {
        await ElMessageBox.confirm(
            `确定删除食谱「${row.name}」吗？删除后该审核记录和提交记录将永久移除，无法恢复；对应菜品不会受影响。`,
            '删除食谱提交',
            { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
        )
    } catch {
        return
    }
    actionLoadingId.value = row.id
    try {
        await deleteAdminRecipe(row.id)
        if (detailVisible.value) {
            detailVisible.value = false
            activeRow.value = null
        }
        ElMessage.success(`已删除食谱提交「${row.name}」`)
        await load()
    } catch (err) {
        ElMessage.error(err?.message || '删除失败')
    } finally {
        actionLoadingId.value = null
    }
}

onMounted(load)
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">食谱审核</h2>
                <div class="page-sub">RECIPE REVIEW · MYSQL</div>
            </div>
            <div class="page-actions">
                <el-tag type="warning" effect="plain">待审核 {{ pendingCount }}</el-tag>
                <el-tag type="success" effect="plain">已通过 {{ approvedCount }}</el-tag>
                <el-tag type="danger" effect="plain">已驳回 {{ rejectedCount }}</el-tag>
                <el-tag effect="plain" class="mono">DATA SOURCE: MYSQL</el-tag>
            </div>
        </div>

        <div class="audit-note">
            审核规则：前台提交的食谱先进入「待审核」，通过后会自动写入菜品库并上架前台，驳回必须填写原因，
            提交人可在前台「个人中心 → 我的食谱」中查看审核结果与驳回原因。
            如果食谱引用了前台刚自定义的新选项，需要先到「字典管理」通过该选项，再回来通过食谱。
            已通过且已生成菜品的食谱需先在「菜品管理」删除对应菜品，之后才能删除审核记录。
        </div>

        <div class="panel">
            <!-- 工具栏 -->
            <div class="toolbar">
                <div class="toolbar-left">
                    <el-input v-model="keyword" placeholder="搜索食谱名 / 提交人" clearable style="width: 230px">
                        <template #prefix>
                            <el-icon><Search /></el-icon>
                        </template>
                    </el-input>

                    <el-select v-model="filterStatus" placeholder="按状态筛选" clearable style="width: 170px">
                        <el-option label="全部状态" value="" />
                        <el-option :label="`待审核 (${pendingCount})`" value="pending" />
                        <el-option :label="`已通过 (${approvedCount})`" value="approved" />
                        <el-option :label="`已驳回 (${rejectedCount})`" value="rejected" />
                    </el-select>

                    <el-button @click="resetFilter">重置</el-button>
                </div>

                <div class="toolbar-right">
                    <span class="mono total-text">TOTAL {{ total }}</span>
                </div>
            </div>

            <!-- 审核列表 -->
            <el-table v-loading="loading" :data="rows" row-key="id" style="width: 100%">
                <el-table-column prop="id" label="编号" width="58" align="center" />

                <el-table-column label="食谱名称" min-width="168">
                    <template #default="{ row }">
                        <EmojiIcon class="cell-emoji" :name="row.emoji" :size="18" />
                        <span class="cell-name">{{ row.name }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="提交人" min-width="120">
                    <template #default="{ row }">
                        <div class="author-cell">
                            <span>{{ row.authorName }}</span>
                            <span class="author-id mono">@{{ row.author }}</span>
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="分类" min-width="118">
                    <template #default="{ row }">
                        <div class="tag-list">
                            <el-tag v-for="c in row.cats" :key="c" size="small" effect="plain">{{ c }}</el-tag>
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="内容概要" min-width="104">
                    <template #default="{ row }">
                        <div class="summary-cell mono">
                            <span>食材 {{ row.materials.length }}</span>
                            <span>步骤 {{ row.steps.length }}</span>
                            <span>贴士 {{ row.tips.length }}</span>
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="提交时间" width="116">
                    <template #default="{ row }">
                        <div class="time-cell mono">{{ datePart(row.submittedAt) }}</div>
                        <div class="time-cell time-sub mono">{{ timePart(row.submittedAt) }}</div>
                    </template>
                </el-table-column>

                <el-table-column label="状态" width="86" align="center">
                    <template #default="{ row }">
                        <el-tag :type="statusTagType(row.status)" size="small" effect="plain">
                            {{ statusLabel(row.status) }}
                        </el-tag>
                    </template>
                </el-table-column>

                <el-table-column label="操作" width="220" align="center">
                    <template #default="{ row }">
                        <el-button link type="primary" @click="openDetail(row)">查看</el-button>
                        <template v-if="row.status === 'pending'">
                            <el-button link type="success" :loading="actionLoadingId === row.id" :disabled="!writable"
                                @click="approve(row)">通过</el-button>
                            <el-button link type="danger" :disabled="!writable" @click="reject(row)">驳回</el-button>
                        </template>
                        <el-tooltip v-if="!canDelete(row)" :content="DELETE_BLOCKED_HINT" placement="top">
                            <span><el-button link type="danger" disabled>删除</el-button></span>
                        </el-tooltip>
                        <el-button v-else link type="danger" :loading="actionLoadingId === row.id" :disabled="!writable"
                            @click="remove(row)">删除</el-button>
                    </template>
                </el-table-column>
            </el-table>

            <div v-if="!loading && !rows.length" class="empty-wrap">
                <el-empty description="没有符合条件的食谱提交" :image-size="72" />
            </div>

            <div class="pager">
                <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total"
                    layout="total, prev, pager, next" @current-change="load" />
            </div>
        </div>

        <!-- ================= 查看详情弹窗 ================= -->
        <el-dialog v-model="detailVisible" width="720px" class="recipe-dialog" :close-on-click-modal="false">
            <template #header>
                <div class="detail-head">
                    <span class="detail-emoji"><EmojiIcon :name="activeRow?.emoji" :size="28" /></span>
                    <div class="detail-head-main">
                        <h4>{{ activeRow?.name }}</h4>
                        <p class="mono">
                            {{ activeRow?.authorName }} @{{ activeRow?.author }} · 提交于 {{ activeRow?.submittedAt || '—' }}
                        </p>
                    </div>
                    <el-tag v-if="activeRow" :type="statusTagType(activeRow.status)" effect="plain">
                        {{ statusLabel(activeRow.status) }}
                    </el-tag>
                </div>
            </template>

            <div v-if="activeRow" class="recipe-detail">
                <div class="detail-tags">
                    <el-tag v-for="c in activeRow.cats" :key="`c-${c}`" effect="plain">{{ c }}</el-tag>
                    <el-tag v-for="t in activeRow.tags" :key="`t-${t}`" type="info" effect="plain" size="small">
                        {{ t }}
                    </el-tag>
                    <el-tag type="warning" effect="plain" size="small">{{ activeRow.badge }}</el-tag>
                </div>

                <div class="detail-stats">
                    <div class="detail-stat">
                        <span>口味</span>
                        <b>{{ activeRow.flavor }}</b>
                    </div>
                    <div class="detail-stat">
                        <span>热量</span>
                        <b>{{ activeRow.kcal }} kcal</b>
                    </div>
                    <div class="detail-stat">
                        <span>耗时</span>
                        <b>{{ activeRow.time }}</b>
                    </div>
                    <div class="detail-stat">
                        <span>参考价</span>
                        <b>¥{{ activeRow.price }} / 份</b>
                    </div>
                </div>

                <div class="detail-grid">
                    <div><span>类型</span>{{ activeRow.type }}</div>
                    <div><span>辣度</span>{{ spicyLabel(activeRow.spicy) }}</div>
                    <div><span>难度</span>{{ activeRow.difficulty }}</div>
                    <div><span>适用场景</span>{{ activeRow.scenes.join(' / ') }}</div>
                    <div><span>主要食材</span>{{ activeRow.ingredients.join(' / ') }}</div>
                    <div><span>分类</span>{{ activeRow.cats.join(' / ') }}</div>
                </div>

                <el-alert v-if="activeRow.status === 'rejected'" type="error" :closable="false" show-icon
                    class="detail-alert" :title="`驳回原因：${activeRow.rejectReason || '—'}`" />
                <el-alert v-else-if="activeRow.status === 'approved'" type="success" :closable="false" show-icon
                    class="detail-alert"
                    :title="`已于 ${activeRow.reviewedAt} 由 ${activeRow.reviewedBy || 'admin'} 通过审核`" />

                <h4 class="detail-section-title">所需食材</h4>
                <div class="material-chips">
                    <span v-for="(m, i) in activeRow.materials" :key="i" class="material-chip">{{ m }}</span>
                </div>

                <h4 class="detail-section-title">烹饪步骤（共 {{ activeRow.steps.length }} 步）</h4>
                <ol class="audit-steps">
                    <li v-for="(s, i) in activeRow.steps" :key="i">
                        <span class="step-index">{{ i + 1 }}</span>
                        <p>{{ s }}</p>
                    </li>
                </ol>

                <h4 class="detail-section-title">小贴士</h4>
                <ul class="audit-tips">
                    <li v-for="(t, i) in activeRow.tips" :key="i">
                        <EmojiIcon class="tip-icon" name="💡" :size="15" />
                        <span>{{ t }}</span>
                    </li>
                </ul>
            </div>

            <template #footer>
                <div class="dialog-footer">
                    <el-button @click="detailVisible = false">关闭</el-button>
                    <el-button v-if="activeRow && canDelete(activeRow)" type="danger" plain
                        :loading="actionLoadingId === activeRow.id" :disabled="!writable"
                        @click="remove(activeRow)">删除</el-button>
                    <template v-if="activeRow && activeRow.status === 'pending'">
                        <el-button type="danger" plain :disabled="!writable" @click="reject(activeRow)">驳回</el-button>
                        <el-button type="primary" :loading="actionLoadingId === activeRow.id" :disabled="!writable"
                            @click="approve(activeRow)">通过审核</el-button>
                    </template>
                </div>
            </template>
        </el-dialog>
    </div>
</template>

<style scoped>
.audit-note {
    margin-bottom: 14px;
    padding: 10px 14px;
    border-left: 3px solid var(--el-color-primary);
    border-radius: 0 4px 4px 0;
    background: rgba(245, 165, 36, .07);
    font-size: 14px;
    line-height: 1.7;
    color: #C9B79A;
}

.total-text {
    font-size: 13.5px;
    letter-spacing: .05em;
    color: var(--el-text-color-secondary);
}

.cell-emoji {
    display: inline-block;
    margin-right: 6px;
    vertical-align: -4px;
}

.cell-name {
    font-weight: 500;
    color: var(--el-text-color-primary);
}

.author-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    line-height: 1.35;
}

.author-id {
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
}

.tag-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

.summary-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12.5px;
    line-height: 1.35;
    color: #9FB0BB;
}

.time-cell {
    font-size: 13px;
    line-height: 1.35;
    color: var(--el-text-color-regular);
}

.time-sub {
    color: var(--el-text-color-secondary);
}

.empty-wrap {
    padding-top: 4px;
}

/* ---------- 详情弹窗 ---------- */
.detail-head {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-right: 24px;
}

.detail-emoji {
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    flex: none;
    border-radius: 8px;
    background: #1B2329;
    border: 1px solid var(--el-border-color);
    line-height: 1;
}

.detail-head-main {
    flex: 1;
    min-width: 0;
}

.detail-head-main h4 {
    margin: 0;
    font-size: 19px;
    font-weight: 600;
    color: var(--el-text-color-primary);
}

.detail-head-main p {
    margin: 4px 0 0;
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
}

.recipe-detail {
    max-height: 66vh;
    overflow-y: auto;
    padding-right: 4px;
}

.detail-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 14px;
}

.detail-stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 12px;
}

.detail-stat {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    border: 1px solid var(--el-border-color);
    border-radius: 4px;
    background: #0E1316;
}

.detail-stat span {
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
}

.detail-stat b {
    font-size: 15px;
    font-weight: 600;
    color: var(--el-color-primary);
}

.detail-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px 18px;
    margin-bottom: 12px;
    padding: 10px 12px;
    border: 1px dashed var(--el-border-color);
    border-radius: 4px;
    font-size: 14px;
    color: var(--el-text-color-regular);
}

.detail-grid span {
    display: inline-block;
    width: 74px;
    color: var(--el-text-color-secondary);
}

.detail-alert {
    margin-bottom: 12px;
}

.detail-section-title {
    position: relative;
    margin: 16px 0 8px;
    padding-left: 10px;
    font-size: 15px;
    font-weight: 600;
    color: var(--el-text-color-primary);
}

.detail-section-title::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: 3px;
    height: 14px;
    transform: translateY(-50%);
    background: var(--el-color-primary);
}

.material-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.material-chip {
    padding: 4px 10px;
    border: 1px solid var(--el-border-color);
    border-radius: 3px;
    background: #171E23;
    font-size: 13.5px;
    color: var(--el-text-color-regular);
}

.audit-steps {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
}

.audit-steps li {
    display: flex;
    align-items: flex-start;
    gap: 10px;
}

.step-index {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    flex: none;
    margin-top: 1px;
    border-radius: 50%;
    background: rgba(245, 165, 36, .16);
    border: 1px solid rgba(245, 165, 36, .45);
    font-family: Consolas, ui-monospace, monospace;
    font-size: 12.5px;
    color: var(--el-color-primary);
}

.audit-steps p {
    margin: 0;
    font-size: 14px;
    line-height: 1.7;
    color: var(--el-text-color-regular);
}

.audit-tips {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: 0;
}

.audit-tips li {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid var(--el-border-color-extra-light);
    border-radius: 3px;
    background: #141A1F;
    font-size: 13.5px;
    line-height: 1.65;
    color: #C9B79A;
}

.tip-icon {
    flex: none;
}

.dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}

@media (max-width: 640px) {
    .detail-stats {
        grid-template-columns: 1fr 1fr;
    }

    .detail-grid {
        grid-template-columns: 1fr;
    }
}
</style>
