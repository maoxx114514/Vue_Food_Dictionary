<script setup>
/* ===================================================================
   MyDictionary.vue —— 字典管理（MYSQL：dictionary_item）
   - 前台用户「＋ 自定义」新增的选项先进入「待审核」
   - 后台：通过 / 驳回（必填原因）/ 编辑 / 停用 / 启用 / 删除 / 新增
   - 删除：任意状态均可删除；删除前弹出关联菜品，存在关联菜品时需先到菜品管理删除菜品
   - 通过后才会在前台筛选与智能推荐里生效
   =================================================================== */
import { ref, reactive, computed, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import EmojiIcon from '../EmojiIcon.vue'
import {
    DICTIONARY_DIMENSIONS,
    SLOT_OPTIONS,
    SLOT_LABEL
} from '../../mock/data.js'
import {
    approveAdminDictionary,
    createAdminDictionary,
    deleteAdminDictionary,
    disableAdminDictionary,
    enableAdminDictionary,
    getAdminDictionaries,
    getAdminDictionaryDishes,
    getDashboard,
    rejectAdminDictionary,
    updateAdminDictionary
} from '../../api/index.js'
import { normalizeDictionaryItem } from '../../utils/normalize.js'

const router = useRouter()

/* -------------------- 维度切换 / 统计 -------------------- */
const activeDim = ref('categories')
const keyword = ref('')
const filterStatus = ref('')
const loading = ref(false)
const saving = ref(false)

/* -------------------- 删除弹窗：关联菜品检查 -------------------- */
const deleteDialogVisible = ref(false)
const deleteTarget = ref(null)
const deleteRelatedDishes = ref([])
const deleteLoading = ref(false)
const deleteSubmitting = ref(false)

const allItems = ref([])
const stats = ref({ pending: 0, approved: 0, rejected: 0, disabled: 0 })
const dimStats = ref({})
const categoryDishCounts = ref({})

const dimInfo = computed(
    () => DICTIONARY_DIMENSIONS.find((d) => d.key === activeDim.value) || DICTIONARY_DIMENSIONS[0]
)

const rows = computed(() => {
    const grouped = {}
    for (const d of DICTIONARY_DIMENSIONS) grouped[d.key] = []
    for (const item of allItems.value) {
        const key = item.dimension || item.dim
        if (grouped[key]) grouped[key].push(item)
    }
    return grouped
})

const activeRows = computed(() => rows.value[activeDim.value] || [])

const pendingCount = computed(() => stats.value.pending || 0)
const approvedCount = computed(() => stats.value.approved || 0)
const rejectedCount = computed(() => stats.value.rejected || 0)
const disabledCount = computed(() => stats.value.disabled || 0)

const dimensionTabs = computed(() =>
    DICTIONARY_DIMENSIONS.map((d) => ({
        ...d,
        pending: dimStats.value[d.key]?.pending || 0
    }))
)

const dimStatusCounts = computed(() => ({
    pending: dimStats.value[activeDim.value]?.pending || 0,
    approved: dimStats.value[activeDim.value]?.approved || 0,
    rejected: dimStats.value[activeDim.value]?.rejected || 0,
    disabled: dimStats.value[activeDim.value]?.disabled || 0
}))

function switchDim(key) {
    if (activeDim.value === key) return
    activeDim.value = key
    keyword.value = ''
    filterStatus.value = ''
}

/* -------------------- 状态标签 -------------------- */
const statusMeta = {
    pending: { label: '待审核', type: 'warning' },
    approved: { label: '已通过', type: 'success' },
    rejected: { label: '已驳回', type: 'danger' },
    disabled: { label: '已停用', type: 'info' }
}
const statusLabel = (status) => statusMeta[status]?.label || status
const statusTagType = (status) => statusMeta[status]?.type || 'info'

function statusTooltip(row) {
    const parts = []
    if (row.status === 'rejected' && row.rejectReason) parts.push(`驳回原因：${row.rejectReason}`)
    if (row.reviewedAt) parts.push(`审核：${row.reviewedBy || 'admin'} · ${row.reviewedAt}`)
    return parts.join('；')
}

/* -------------------- 筛选 -------------------- */
const filtered = computed(() =>
    activeRows.value.filter((r) => {
        const kw = keyword.value.trim()
        const okKeyword =
            !kw ||
            [r.name, r.desc, r.createdBy, r.rejectReason].some((t) =>
                String(t || '').includes(kw)
            )
        const okStatus = !filterStatus.value || r.status === filterStatus.value
        return okKeyword && okStatus
    })
)

function resetFilter() {
    keyword.value = ''
    filterStatus.value = ''
}

/* -------------------- 维度特有信息 -------------------- */
const dishCount = (name) => categoryDishCounts.value[name] || 0
const placeholderMap = {
    categories: '例如：一人食',
    flavors: '例如：麻辣',
    dishTypes: '例如：卤味',
    ingredients: '例如：海鲜',
    scenes: '例如：聚会'
}

/* -------------------- 新增 / 编辑弹窗 -------------------- */
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()
const form = reactive({
    id: '',
    name: '',
    sort: 1,
    desc: '',
    slot: 'other',
    seafood: false
})

const rules = {
    name: [
        { required: true, message: '请输入选项名称', trigger: 'blur' },
        { max: 20, message: '最多 20 个字', trigger: 'blur' }
    ]
}

const slotDesc = computed(
    () => SLOT_OPTIONS.find((s) => s.value === form.slot)?.desc || ''
)

function nextSort() {
    return activeRows.value.reduce((max, r) => Math.max(max, Number(r.sort) || 0), 0) + 1
}

function openAdd() {
    isEdit.value = false
    Object.assign(form, {
        id: '',
        name: '',
        sort: nextSort(),
        desc: '',
        slot: 'other',
        seafood: false
    })
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row) {
    if (row.status === 'rejected') return
    isEdit.value = true
    Object.assign(form, {
        id: row.id,
        name: row.name,
        sort: row.sort ?? 1,
        desc: row.desc || '',
        slot: row.slot || 'other',
        seafood: !!row.seafood
    })
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
}

async function loadData() {
    loading.value = true
    try {
        const [dictData, dashData] = await Promise.all([getAdminDictionaries(), getDashboard()])
        allItems.value = (dictData.items || []).map(normalizeDictionaryItem)
        stats.value = dictData.stats || { pending: 0, approved: 0, rejected: 0, disabled: 0 }
        dimStats.value = dictData.dimStats || {}
        const counts = {}
        for (const c of dashData.categoryDistribution || []) counts[c.name] = c.count
        categoryDishCounts.value = counts
    } catch (err) {
        ElMessage.error(err?.message || '加载字典失败')
    } finally {
        loading.value = false
    }
}

async function submit() {
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    const name = form.name.trim()
    const payload = {
        dimension: activeDim.value,
        name,
        sort: Number(form.sort) || 1,
        desc: form.desc.trim()
    }
    if (activeDim.value === 'dishTypes') payload.slot = form.slot
    if (activeDim.value === 'ingredients') payload.isSeafood = !!form.seafood

    saving.value = true
    try {
        if (isEdit.value) {
            await updateAdminDictionary(form.id, payload)
            ElMessage.success('字典选项已更新')
        } else {
            await createAdminDictionary(payload)
            ElMessage.success(`已新增「${name}」`)
        }
        dialogVisible.value = false
        await loadData()
    } catch (err) {
        ElMessage.error(err?.message || '保存失败')
    } finally {
        saving.value = false
    }
}

/* -------------------- 审核 / 停用 / 启用 / 删除 -------------------- */
function approve(row) {
    if (row.status !== 'pending') return
    ElMessageBox.confirm(`确定通过选项「${row.name}」吗？通过后会进入前台筛选与智能推荐。`, '通过审核', {
        type: 'success',
        confirmButtonText: '通过',
        cancelButtonText: '取消'
    })
        .then(async () => {
            try {
                await approveAdminDictionary(row.id)
                ElMessage.success(`已通过「${row.name}」`)
                await loadData()
            } catch (err) {
                ElMessage.error(err?.message || '操作失败')
            }
        })
        .catch(() => { })
}

function reject(row) {
    if (row.status !== 'pending') return
    ElMessageBox.prompt('请填写驳回原因，提交人可在前台看到。', `驳回「${row.name}」`, {
        inputPlaceholder: '例如：与已有选项重复，请换一个名称',
        inputValidator: (value) => (value && value.trim() ? true : '驳回原因不能为空'),
        confirmButtonText: '驳回',
        cancelButtonText: '取消',
        type: 'warning'
    })
        .then(async ({ value }) => {
            try {
                await rejectAdminDictionary(row.id, value.trim())
                ElMessage.success(`已驳回「${row.name}」`)
                await loadData()
            } catch (err) {
                ElMessage.error(err?.message || '操作失败')
            }
        })
        .catch(() => { })
}

function disable(row) {
    if (row.status !== 'approved') return
    ElMessageBox.confirm(`确定停用「${row.name}」吗？停用后前台筛选 / 推荐不再使用它。`, '停用选项', {
        type: 'warning',
        confirmButtonText: '停用',
        cancelButtonText: '取消'
    })
        .then(async () => {
            try {
                await disableAdminDictionary(row.id)
                ElMessage.success(`已停用「${row.name}」`)
                await loadData()
            } catch (err) {
                ElMessage.error(err?.message || '操作失败')
            }
        })
        .catch(() => { })
}

async function enable(row) {
    if (row.status !== 'disabled') return
    try {
        await enableAdminDictionary(row.id)
        ElMessage.success(`已启用「${row.name}」`)
        await loadData()
    } catch (err) {
        ElMessage.error(err?.message || '操作失败')
    }
}

/* 点击删除：先打开弹窗并查询该字典项当前关联的菜品。
   关联菜品未清空时不允许删除字典项，必须先去「菜品管理」删除这些菜品。 */
function openDeleteDialog(row) {
    deleteTarget.value = row
    deleteRelatedDishes.value = []
    deleteDialogVisible.value = true
    loadDeleteRelated()
}

async function loadDeleteRelated() {
    if (!deleteTarget.value) return
    deleteLoading.value = true
    try {
        const data = await getAdminDictionaryDishes(deleteTarget.value.id)
        deleteRelatedDishes.value = data.dishes || []
    } catch (err) {
        ElMessage.error(err?.message || '查询关联菜品失败')
        deleteRelatedDishes.value = []
    } finally {
        deleteLoading.value = false
    }
}

async function confirmDelete() {
    if (!deleteTarget.value || deleteRelatedDishes.value.length > 0) return
    deleteSubmitting.value = true
    try {
        await deleteAdminDictionary(deleteTarget.value.id)
        ElMessage.success('已删除')
        deleteDialogVisible.value = false
        await loadData()
    } catch (err) {
        ElMessage.error(err?.message || '操作失败')
        // 可能是弹窗打开后又有菜品引用了该选项，刷新一下关联列表
        await loadDeleteRelated()
    } finally {
        deleteSubmitting.value = false
    }
}

function goManageDishes() {
    deleteDialogVisible.value = false
    router.push('/home/dishes')
}

onMounted(loadData)
</script>

<template>
    <div>
        <div class="page-header">
            <div>
                <h2 class="page-title">字典管理</h2>
                <div class="page-sub">DICTIONARY MANAGEMENT · MYSQL</div>
            </div>
            <div class="page-actions">
                <el-tag type="warning" effect="plain">待审核 {{ pendingCount }}</el-tag>
                <el-tag type="success" effect="plain">已通过 {{ approvedCount }}</el-tag>
                <el-tag type="danger" effect="plain">已驳回 {{ rejectedCount }}</el-tag>
                <el-tag type="info" effect="plain">已停用 {{ disabledCount }}</el-tag>
                <el-tag effect="plain" class="mono">DATA SOURCE: MYSQL</el-tag>
            </div>
        </div>

        <div class="dict-note">
            审核规则：前台用户「＋ 自定义」新增的选项先到「待审核」，通过后才会在筛选和智能推荐里生效；驳回需填写原因。
            菜品类型的「推荐角色」决定它在智能推荐里算主食 / 荤菜 / 素菜 / 汤品 / 甜品 / 其他；主要食材的「海鲜标记」决定「不要海鲜」忌口是否排除它。
        </div>

        <div v-loading="loading" class="panel">
            <!-- 维度切换 -->
            <div class="dim-tabs">
                <button v-for="d in dimensionTabs" :key="d.key" type="button" class="dim-tab"
                    :class="{ 'is-active': activeDim === d.key }" @click="switchDim(d.key)">
                    {{ d.label }}
                    <span v-if="d.pending" class="tab-badge">{{ d.pending }} 待审</span>
                </button>
            </div>
            <div class="dim-desc">
                {{ dimInfo.label }}：{{ dimInfo.desc }}
            </div>

            <!-- 工具栏 -->
            <div class="toolbar">
                <div class="toolbar-left">
                    <el-input v-model="keyword" placeholder="搜索选项名称 / 说明 / 提交人" clearable
                        style="width: 250px">
                        <template #prefix>
                            <el-icon><Search /></el-icon>
                        </template>
                    </el-input>

                    <el-select v-model="filterStatus" placeholder="按状态筛选" clearable style="width: 170px">
                        <el-option label="全部状态" value="" />
                        <el-option :label="`待审核 (${dimStatusCounts.pending})`" value="pending" />
                        <el-option :label="`已通过 (${dimStatusCounts.approved})`" value="approved" />
                        <el-option :label="`已驳回 (${dimStatusCounts.rejected})`" value="rejected" />
                        <el-option :label="`已停用 (${dimStatusCounts.disabled})`" value="disabled" />
                    </el-select>

                    <el-button @click="resetFilter">重置</el-button>
                </div>

                <div class="toolbar-right">
                    <span class="mono total-text">TOTAL {{ filtered.length }} / {{ activeRows.length }}</span>
                    <el-button type="primary" @click="openAdd">
                        <el-icon><Plus /></el-icon>
                        新增{{ dimInfo.label }}
                    </el-button>
                </div>
            </div>

            <!-- 选项表格 -->
            <el-table :data="filtered" row-key="id" style="width: 100%">
                <el-table-column label="编号" width="106" align="center">
                    <template #default="{ row }">
                        <span class="id-cell mono">{{ row.id }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="名称" min-width="112">
                    <template #default="{ row }">
                        <span class="cell-name">{{ row.name }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="状态" width="90" align="center">
                    <template #default="{ row }">
                        <el-tooltip :disabled="!statusTooltip(row)" :content="statusTooltip(row)" placement="top">
                            <el-tag :type="statusTagType(row.status)" size="small" effect="plain">
                                {{ statusLabel(row.status) }}
                            </el-tag>
                        </el-tooltip>
                    </template>
                </el-table-column>

                <el-table-column v-if="activeDim === 'categories'" label="菜品数量" width="88" align="center">
                    <template #default="{ row }">
                        <el-tag size="small" effect="plain" :type="dishCount(row.name) > 0 ? 'primary' : 'info'">
                            {{ dishCount(row.name) }} 道
                        </el-tag>
                    </template>
                </el-table-column>

                <el-table-column v-else-if="activeDim === 'dishTypes'" label="推荐角色" width="96" align="center">
                    <template #default="{ row }">
                        <el-tag size="small" effect="plain">{{ SLOT_LABEL[row.slot] || '其他' }}</el-tag>
                    </template>
                </el-table-column>

                <el-table-column v-else-if="activeDim === 'ingredients'" label="海鲜" width="90" align="center">
                    <template #default="{ row }">
                        <el-tag size="small" effect="plain" :type="row.seafood ? 'warning' : 'info'">
                            {{ row.seafood ? '海鲜' : '非海鲜' }}
                        </el-tag>
                    </template>
                </el-table-column>

                <el-table-column label="排序" width="60" align="center">
                    <template #default="{ row }">
                        <span class="mono">{{ row.sort }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="说明" min-width="150">
                    <template #default="{ row }">
                        <div class="desc-cell">{{ row.desc || '—' }}</div>
                        <div v-if="row.status === 'rejected' && row.rejectReason" class="reject-line">
                            驳回原因：{{ row.rejectReason }}
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="来源" width="108">
                    <template #default="{ row }">
                        <div class="source-cell">{{ row.createdBy || '—' }}</div>
                        <div class="source-cell source-sub mono">{{ row.createdAt }}</div>
                    </template>
                </el-table-column>

                <el-table-column label="操作" width="200" align="center">
                    <template #default="{ row }">
                        <template v-if="row.status === 'pending'">
                            <el-button link type="success" size="small" @click="approve(row)">通过</el-button>
                            <el-button link type="danger" size="small" @click="reject(row)">驳回</el-button>
                            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
                            <el-button link type="danger" size="small" @click="openDeleteDialog(row)">删除</el-button>
                        </template>
                        <template v-else-if="row.status === 'approved'">
                            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
                            <el-button link type="warning" size="small" @click="disable(row)">停用</el-button>
                            <el-button link type="danger" size="small" @click="openDeleteDialog(row)">删除</el-button>
                        </template>
                        <template v-else-if="row.status === 'disabled'">
                            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
                            <el-button link type="success" size="small" @click="enable(row)">启用</el-button>
                            <el-button link type="danger" size="small" @click="openDeleteDialog(row)">删除</el-button>
                        </template>
                        <template v-else>
                            <el-button link type="danger" size="small" @click="openDeleteDialog(row)">删除</el-button>
                        </template>
                    </template>
                </el-table-column>
            </el-table>

            <div v-if="!filtered.length" class="empty-wrap">
                <el-empty description="没有符合条件的选项" :image-size="72" />
            </div>
        </div>

        <!-- ================= 新增 / 编辑弹窗 ================= -->
        <el-dialog v-model="dialogVisible" :title="isEdit ? `编辑${dimInfo.label}选项` : `新增${dimInfo.label}选项`"
            width="560px" :close-on-click-modal="false">
            <el-form ref="formRef" :model="form" :rules="rules" label-width="112px">
                <el-form-item label="选项名称" prop="name">
                    <el-input v-model.trim="form.name" maxlength="20" show-word-limit
                        :placeholder="placeholderMap[activeDim]" />
                </el-form-item>

                <el-form-item label="排序">
                    <el-input-number v-model="form.sort" :min="1" :max="999" />
                    <span class="form-hint">数字越小越靠前</span>
                </el-form-item>

                <template v-if="activeDim === 'dishTypes'">
                    <el-form-item label="推荐角色">
                        <el-select v-model="form.slot" style="width: 100%">
                            <el-option v-for="s in SLOT_OPTIONS" :key="s.value" :label="`${s.label}（${s.value}）`"
                                :value="s.value" />
                        </el-select>
                        <div class="form-hint form-hint--block">{{ slotDesc }}</div>
                    </el-form-item>
                </template>

                <template v-if="activeDim === 'ingredients'">
                    <el-form-item label="海鲜类">
                        <el-switch v-model="form.seafood" active-text="是" inactive-text="否" />
                        <div class="form-hint form-hint--block">
                            选「是」后，智能推荐里勾选「不要海鲜」时会排除使用了该食材的菜品
                        </div>
                    </el-form-item>
                </template>

                <el-form-item label="说明">
                    <el-input v-model.trim="form.desc" type="textarea" :rows="2" maxlength="100" show-word-limit
                        placeholder="这个选项的简短说明（选填）" />
                </el-form-item>

                <div v-if="!isEdit" class="form-hint form-hint--block">
                    后台新增的选项会直接标记为「已通过」，可在前台筛选与智能推荐中使用。
                </div>
            </el-form>

            <template #footer>
                <el-button @click="dialogVisible = false">取消</el-button>
                <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
            </template>
        </el-dialog>

        <!-- ================= 删除字典项（关联菜品检查） ================= -->
        <el-dialog v-model="deleteDialogVisible" title="删除选项" width="620px" :close-on-click-modal="false">
            <template v-if="deleteTarget">
                <div class="delete-target">
                    <span class="delete-target-name">「{{ deleteTarget.name }}」</span>
                    <el-tag :type="statusTagType(deleteTarget.status)" size="small" effect="plain">
                        {{ statusLabel(deleteTarget.status) }}
                    </el-tag>
                </div>

                <div v-loading="deleteLoading" class="delete-related">
                    <template v-if="deleteRelatedDishes.length">
                        <div class="delete-warn">
                            该选项目前被以下 <b>{{ deleteRelatedDishes.length }}</b> 道菜品关联，请先在「菜品管理」中删除这些菜品，才能删除该选项。
                        </div>
                        <el-table :data="deleteRelatedDishes" size="small" max-height="320">
                            <el-table-column label="编号" width="72" align="center">
                                <template #default="{ row }">
                                    <span class="mono">{{ row.id }}</span>
                                </template>
                            </el-table-column>
                            <el-table-column label="菜品" min-width="180">
                                <template #default="{ row }">
                                    <span class="related-dish">
                                        <img v-if="row.image" :src="row.image" class="related-dish-img" alt="" />
                                        <EmojiIcon v-else :name="row.emoji || '🍳'" :size="22" />
                                        {{ row.name }}
                                    </span>
                                </template>
                            </el-table-column>
                            <el-table-column label="状态" width="90" align="center">
                                <template #default="{ row }">
                                    <el-tag size="small" effect="plain" :type="row.isOnShelf ? 'success' : 'info'">
                                        {{ row.isOnShelf ? '已上架' : '已下架' }}
                                    </el-tag>
                                </template>
                            </el-table-column>
                        </el-table>
                    </template>
                    <template v-else-if="!deleteLoading">
                        <div class="delete-empty">
                            该选项当前没有关联菜品。确定删除「{{ deleteTarget.name }}」吗？删除后不可恢复。
                        </div>
                    </template>
                </div>
            </template>

            <template #footer>
                <el-button @click="deleteDialogVisible = false">取消</el-button>
                <template v-if="deleteRelatedDishes.length">
                    <el-button :loading="deleteLoading" @click="loadDeleteRelated">刷新关联菜品</el-button>
                    <el-button type="warning" @click="goManageDishes">去菜品管理</el-button>
                </template>
                <el-button v-else type="danger" :loading="deleteSubmitting" :disabled="deleteLoading"
                    @click="confirmDelete">
                    确认删除
                </el-button>
            </template>
        </el-dialog>
    </div>
</template>

<style scoped>
.dict-note {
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

.toolbar-right {
    display: flex;
    align-items: center;
    gap: 12px;
}

.dim-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
}

.dim-tab {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border: 1px solid #2A343B;
    border-radius: 4px;
    background: transparent;
    color: var(--el-text-color-regular);
    font-family: inherit;
    font-size: 15px;
    cursor: pointer;
    transition: border-color .15s ease, background .15s ease, color .15s ease;
}

.dim-tab:hover {
    border-color: #4A5A66;
    color: var(--el-text-color-primary);
}

.dim-tab.is-active {
    border-color: var(--el-color-primary);
    background: rgba(245, 165, 36, .12);
    color: var(--el-color-primary);
    font-weight: 600;
}

.tab-badge {
    padding: 1px 7px;
    border-radius: 999px;
    background: rgba(245, 165, 36, .18);
    color: var(--el-color-primary);
    font-family: Consolas, ui-monospace, monospace;
    font-size: 11.5px;
    line-height: 1.6;
}

.dim-desc {
    margin-bottom: 14px;
    font-size: 13.5px;
    color: var(--el-text-color-secondary);
}

.id-cell {
    font-size: 12px;
    white-space: nowrap;
    color: var(--el-text-color-regular);
}

.cell-name {
    font-weight: 500;
    color: var(--el-text-color-primary);
}

.desc-cell {
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--el-text-color-regular);
}

.reject-line {
    margin-top: 3px;
    font-size: 12.5px;
    line-height: 1.5;
    color: #F56C6C;
}

.source-cell {
    font-size: 13.5px;
    line-height: 1.4;
    color: var(--el-text-color-regular);
}

.source-sub {
    font-size: 12px;
    color: var(--el-text-color-secondary);
}

.empty-wrap {
    padding-top: 4px;
}

.form-hint {
    margin-left: 12px;
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
}

.form-hint--block {
    display: block;
    flex-basis: 100%;
    margin: 4px 0 0;
    line-height: 1.6;
}

.delete-target {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
    font-size: 15px;
    color: var(--el-text-color-primary);
}

.delete-target-name {
    font-weight: 600;
}

.delete-related {
    min-height: 96px;
}

.delete-warn {
    margin-bottom: 12px;
    padding: 10px 12px;
    border-left: 3px solid var(--el-color-warning);
    border-radius: 0 4px 4px 0;
    background: rgba(230, 162, 60, .08);
    font-size: 13.5px;
    line-height: 1.7;
    color: #E6BE84;
}

.delete-empty {
    padding: 16px 12px;
    border-radius: 4px;
    background: rgba(255, 255, 255, .03);
    font-size: 14px;
    line-height: 1.7;
    color: var(--el-text-color-regular);
}

.related-dish {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--el-text-color-primary);
}

.related-dish-img {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    object-fit: cover;
}

@media (max-width: 900px) {
    .page-header {
        flex-wrap: wrap;
    }

    .page-title {
        white-space: nowrap;
    }

    .page-actions {
        flex-wrap: wrap;
    }

    .toolbar-left {
        flex-wrap: wrap;
        width: 100%;
    }

    .toolbar-left .el-input,
    .toolbar-left .el-select {
        width: 100% !important;
    }

    .toolbar-right {
        flex-wrap: wrap;
        width: 100%;
        justify-content: space-between;
    }
}
</style>
