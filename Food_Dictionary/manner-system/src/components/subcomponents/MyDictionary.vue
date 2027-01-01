<script setup>
// [文件说明] 后台字典管理页（口味/场景增删改查）

import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAdminDictionaries, getAdminDictionaryDishes, createAdminDictionary, updateAdminDictionary, deleteAdminDictionary } from '../../api/index.js'
// 当前字典维度、关键词与列表状态
const dim = ref('flavors'), keyword = ref(''), loading = ref(false), rows = ref([])
// 弹窗开关和表单数据
const dialog = ref(false), related = ref(null)
// 页面表单数据
const form = ref({ id: null, name: '', description: '', sort: 0 })
// 字典维度选项
const dims = [{ key: 'flavors', label: '口味' }, { key: 'scenes', label: '场景' }]
// 当前维度的中文名称
const dimLabel = computed(() => dims.find(d => d.key === dim.value)?.label || '')
// 加载当前页列表数据
async function load() { loading.value = true; try { const r = await getAdminDictionaries({ dimension: dim.value, keyword: keyword.value.trim() || undefined }); rows.value = r.items || [] } finally { loading.value = false } }
// 监听状态变化并刷新数据
watch([dim, keyword], load); onMounted(load)
// 打开新增弹窗并初始化表单
function add() { form.value = { id: null, name: '', description: '', sort: rows.value.length + 1 }; dialog.value = true }
// 打开编辑弹窗并回填当前行数据
function edit(row) { form.value = { id: row.id, name: row.name, description: row.description || row.desc || '', sort: row.sort || 0 }; dialog.value = true }
// 校验并保存表单（新增或编辑）
async function save() { if (!form.value.name.trim()) return ElMessage.warning('请填写名称'); const payload = { dimension: dim.value, name: form.value.name.trim(), description: form.value.description.trim(), sort: Number(form.value.sort) || 0 }; try { if (form.value.id) await updateAdminDictionary(form.value.id, payload); else await createAdminDictionary(payload); ElMessage.success('已保存'); dialog.value = false; load() } catch (e) { ElMessage.error(e.message || '保存失败') } }
// 确认后删除当前项
async function remove(row) { try { await ElMessageBox.confirm('确定删除「' + row.name + '」吗？', '删除字典项', { type: 'warning' }); await deleteAdminDictionary(row.id); ElMessage.success('已删除'); load() } catch (e) { if (!e || e === 'cancel' || e === 'close') return; if ((e.message || '').includes('关联') || e?.response?.status === 409) { const r = await getAdminDictionaryDishes(row.id); related.value = { row, dishes: r.items || r.dishes || r || [] }; } else ElMessage.error(e.message || '删除失败') } }
</script>
<template>
<div class="page">
  <h2>字典管理</h2>
  <el-tabs v-model="dim"><el-tab-pane v-for="d in dims" :key="d.key" :label="d.label" :name="d.key" /></el-tabs>
  <div class="toolbar"><el-input v-model="keyword" placeholder="搜索名称" clearable style="width:220px" /><el-button type="primary" @click="add">新增{{ dimLabel }}</el-button></div>
  <el-table :data="rows" v-loading="loading" border>
    <el-table-column prop="name" label="名称" /><el-table-column prop="description" label="说明" /><el-table-column prop="sort" label="排序" width="80" /><el-table-column label="操作" width="150"><template #default="{row}"><el-button link type="primary" @click="edit(row)">编辑</el-button><el-button link type="danger" @click="remove(row)">删除</el-button></template></el-table-column>
  </el-table>
  <el-dialog v-model="dialog" :title="(form.id?'编辑':'新增') + dimLabel" width="420px"><el-form label-width="70px"><el-form-item label="名称" required><el-input v-model="form.name" maxlength="20" /></el-form-item><el-form-item label="说明"><el-input v-model="form.description" type="textarea" maxlength="100" /></el-form-item><el-form-item label="排序"><el-input-number v-model="form.sort" :min="0" /></el-form-item></el-form><template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">保存</el-button></template></el-dialog>
  <el-dialog :model-value="!!related" title="无法删除：有关联菜品" width="520px" @close="related=null"><p>该选项下仍有菜品，请先到「菜品管理」修改这些菜品的口味/场景。</p><el-table :data="related?.dishes || []" max-height="300"><el-table-column prop="name" label="菜品" /><el-table-column label="状态"><template #default="{row}">{{ row.isOnShelf ? '上架' : '下架' }}</template></el-table-column></el-table></el-dialog>
</div>
</template>