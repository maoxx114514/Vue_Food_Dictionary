<script setup>
// [文件说明] 后台食谱审核页

import { ref, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAdminRecipes, getAdminRecipe, approveAdminRecipe, rejectAdminRecipe, deleteAdminRecipe } from '../../api/index.js'
// 加载状态
const loading = ref(false), rows = ref([]), total = ref(0), page = ref(1), pageSize = ref(8), status = ref(''), keyword = ref('')
// 食谱详情弹窗状态
const detail = ref(false), active = ref(null)
// 审核状态下拉选项
const statusOptions = [{ label: '全部', value: '' }, { label: '待审核', value: 'pending' }, { label: '已通过', value: 'approved' }, { label: '已驳回', value: 'rejected' }]
// 审核状态文字
const statusLabel = s => ({ pending: '待审核', approved: '已通过', rejected: '已驳回' }[s] || s)
// 审核状态标签样式
const statusType = s => ({ pending: 'warning', approved: 'success', rejected: 'danger' }[s] || 'info')
// 加载当前页列表数据
async function load() { loading.value = true; try { const r = await getAdminRecipes({ status: status.value || undefined, keyword: keyword.value.trim() || undefined, page: page.value, pageSize: pageSize.value }); rows.value = r.items || []; total.value = r.total || 0 } finally { loading.value = false } }
// 监听状态变化并刷新数据
watch([status, page, pageSize], load); onMounted(load)
// 打开详情弹窗
async function open(row) { const r = await getAdminRecipe(row.id); active.value = r; detail.value = true }
// 审核通过食谱
async function approve(row) { try { await ElMessageBox.confirm('通过后会将食谱生成到菜品库并上架，确定通过？', '审核通过', { type: 'warning' }); await approveAdminRecipe(row.id); ElMessage.success('已通过'); detail.value = false; load() } catch (e) { if (e === 'cancel' || e === 'close') return; ElMessage.error(e.message || '操作失败') } }
// 填写驳回原因并驳回食谱
async function reject(row) { try { const { value } = await ElMessageBox.prompt('请填写驳回原因', '驳回食谱', { inputPattern: /\S+/, inputErrorMessage: '驳回原因不能为空' }); await rejectAdminRecipe(row.id, value.trim()); ElMessage.success('已驳回'); detail.value = false; load() } catch (e) { if (e === 'cancel' || e === 'close') return; ElMessage.error(e.message || '操作失败') } }
// 确认后删除当前项
async function remove(row) { try { await ElMessageBox.confirm('确定删除该食谱投稿吗？', '删除', { type: 'warning' }); await deleteAdminRecipe(row.id); ElMessage.success('已删除'); load() } catch (e) { if (e === 'cancel' || e === 'close') return; ElMessage.error(e.message || '删除失败') } }
</script>
<template>
<div class="page">
  <h2>食谱审核</h2>
  <div class="toolbar"><el-input v-model="keyword" placeholder="搜索食谱名 / 提交人" clearable style="width:240px" @keyup.enter="load" /><el-select v-model="status" style="width:140px"><el-option v-for="o in statusOptions" :key="o.value" :label="o.label" :value="o.value" /></el-select><el-button @click="load">搜索</el-button></div>
  <el-table :data="rows" v-loading="loading" border>
    <el-table-column prop="id" label="编号" width="70" /><el-table-column label="食谱名称"><template #default="{row}"><img :src="row.imageUrl || row.icon" class="ico" />{{ row.name }}</template></el-table-column>
    <el-table-column label="提交人"><template #default="{row}">{{ row.submitterUsername || row.author || '-' }}</template></el-table-column>
    <el-table-column prop="createdAt" label="提交时间" width="170" /><el-table-column label="状态" width="100"><template #default="{row}"><el-tag :type="statusType(row.status)">{{ statusLabel(row.status) }}</el-tag></template></el-table-column>
    <el-table-column label="操作" width="220"><template #default="{row}"><el-button link type="primary" @click="open(row)">查看</el-button><el-button v-if="row.status==='pending'" link type="success" @click="approve(row)">通过</el-button><el-button v-if="row.status==='pending'" link type="danger" @click="reject(row)">驳回</el-button><el-button v-if="row.status!=='approved'" link type="danger" @click="remove(row)">删除</el-button></template></el-table-column>
  </el-table>
  <el-pagination v-model:current-page="page" v-model:page-size="pageSize" :total="total" layout="total, prev, pager, next" />
  <el-dialog v-model="detail" title="食谱详情" width="640px">
    <template v-if="active"><h3>{{ active.name }}</h3><p>口味：{{ active.flavor }}　场景：{{ active.scenes?.join('、') }}　热量：{{ active.kcal }} kcal　耗时：{{ active.minutes }} 分钟</p><p v-if="active.rejectReason">驳回原因：{{ active.rejectReason }}</p><h4>所需食材</h4><div>{{ (active.materials||[]).join('、') }}</div><h4>步骤</h4><ol><li v-for="(s,i) in active.steps||[]" :key="i">{{ s }}</li></ol><h4>小贴士</h4><ul><li v-for="(t,i) in active.tips||[]" :key="i">{{ t }}</li></ul></template>
    <template #footer><el-button @click="detail=false">关闭</el-button><template v-if="active?.status==='pending'"><el-button type="danger" @click="reject(active)">驳回</el-button><el-button type="primary" @click="approve(active)">通过审核</el-button></template></template>
  </el-dialog>
</div>
</template>
<style scoped>.toolbar{display:flex;gap:10px;margin-bottom:14px;flex-wrap:wrap}.ico{width:22px;height:22px;vertical-align:middle;margin-right:6px}.page{display:flex;flex-direction:column;gap:10px}</style>