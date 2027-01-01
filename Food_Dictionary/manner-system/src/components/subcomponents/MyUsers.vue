<script setup>
// [文件说明] 后台管理员账号管理页

import { ref, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAdminUsers, createAdminUser, updateAdminUser, resetAdminUserPassword, deleteAdminUser } from '../../api/index.js'
// 列表、分页、搜索与加载状态
const rows = ref([]), total = ref(0), page = ref(1), pageSize = ref(10), keyword = ref(''), loading = ref(false)
// 弹窗开关和表单数据
const dialog = ref(false), form = ref({ id: null, username: '', displayName: '', password: '', status: true })
// 加载当前页列表数据
async function load() { loading.value = true; try { const r = await getAdminUsers({ keyword: keyword.value.trim() || undefined, page: page.value, pageSize: pageSize.value }); rows.value = r.items || []; total.value = r.total || 0 } finally { loading.value = false } }
// 页面初始化时加载数据
onMounted(load); watch(page, load)
// 打开新增弹窗并初始化表单
function add() { form.value = { id: null, username: '', displayName: '', password: '', status: true }; dialog.value = true }
// 打开编辑弹窗并回填当前行数据
function edit(row) { form.value = { id: row.id, username: row.username, displayName: row.displayName || row.name || '', password: '', status: Boolean(row.status) }; dialog.value = true }
// 校验并保存表单（新增或编辑）
async function save() { try { if (form.value.id) await updateAdminUser(form.value.id, { displayName: form.value.displayName, status: form.value.status }); else await createAdminUser({ username: form.value.username, displayName: form.value.displayName || form.value.username, password: form.value.password, status: form.value.status }); ElMessage.success('已保存'); dialog.value = false; load() } catch (e) { ElMessage.error(e.message || '保存失败') } }
// 切换上架/启用状态
async function toggle(row) { try { await updateAdminUser(row.id, { displayName: row.displayName || row.name || row.username, status: !row.status }); ElMessage.success('已更新'); load() } catch (e) { ElMessage.error(e.message || '操作失败') } }
// 重置密码或条件
async function reset(row) { try { const { value } = await ElMessageBox.prompt('输入新密码（至少 6 位）', '重置密码', { inputType: 'password', inputPattern: /^.{6,}$/, inputErrorMessage: '密码至少 6 位' }); await resetAdminUserPassword(row.id, value); ElMessage.success('密码已重置') } catch (e) { if (e === 'cancel' || e === 'close') return; ElMessage.error(e.message || '操作失败') } }
// 确认后删除当前项
async function remove(row) { try { await ElMessageBox.confirm('确定删除管理员「' + row.username + '」吗？', '删除', { type: 'warning' }); await deleteAdminUser(row.id); ElMessage.success('已删除'); load() } catch (e) { if (e === 'cancel' || e === 'close') return; ElMessage.error(e.message || '删除失败') } }
</script>
<template>
<div class="page">
  <h2>管理员管理</h2>
  <div class="toolbar"><el-input v-model="keyword" placeholder="搜索账号 / 显示名称" clearable style="width:240px" @keyup.enter="load" /><el-button @click="load">搜索</el-button><span style="flex:1"/><el-button type="primary" @click="add">新增账号</el-button></div>
  <el-table :data="rows" v-loading="loading" border><el-table-column prop="id" label="编号" width="70"/><el-table-column prop="username" label="账号"/><el-table-column prop="displayName" label="显示名称"/><el-table-column label="状态" width="100"><template #default="{row}"><el-tag :type="row.status?'success':'info'">{{ row.status?'启用':'停用' }}</el-tag></template></el-table-column><el-table-column label="最近登录" prop="lastLoginAt" width="180"/><el-table-column label="操作" width="240"><template #default="{row}"><el-button link type="primary" @click="edit(row)">编辑</el-button><el-button link @click="toggle(row)">{{ row.status?'停用':'启用' }}</el-button><el-button link @click="reset(row)">重置密码</el-button><el-button link type="danger" :disabled="row.isSelf" @click="remove(row)">删除</el-button></template></el-table-column></el-table>
  <el-pagination v-model:current-page="page" :total="total" :page-size="pageSize" layout="total, prev, pager, next"/>
  <el-dialog v-model="dialog" :title="form.id?'编辑管理员':'新增管理员'" width="420px"><el-form label-width="90px"><el-form-item label="账号" required><el-input v-model="form.username" :disabled="!!form.id" maxlength="16"/></el-form-item><el-form-item label="显示名称"><el-input v-model="form.displayName" maxlength="20"/></el-form-item><el-form-item v-if="!form.id" label="密码" required><el-input v-model="form.password" type="password" show-password/></el-form-item><el-form-item label="启用"><el-switch v-model="form.status"/></el-form-item></el-form><template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">保存</el-button></template></el-dialog>
</div></template>