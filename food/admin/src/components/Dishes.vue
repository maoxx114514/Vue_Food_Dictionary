<script setup>
// [文件说明] 后台菜品管理页（增删改查、上下架、图片上传）

import { ref, reactive, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAdminDishes, createAdminDish, updateAdminDish, deleteAdminDish, setAdminDishStatus, getPublicDictionaries } from '../../api/index.js'
import { dishPayload, normalizeDish, ICON_OPTIONS } from '../../utils/index.js'
import ImageUploader from '../ImageUploader.vue'
// 列表、分页、搜索与加载状态
const rows = ref([]), total = ref(0), page = ref(1), pageSize = ref(8), keyword = ref(''), loading = ref(false), dict = reactive({ flavors: [], scenes: [] })
// 弹窗开关和表单数据
const dialog = ref(false), form = ref({})
// 生成新增菜品的空白表单
const empty = () => ({ id: null, name: '', icon: ICON_OPTIONS[0], imageUrl: '', flavor: '', scenes: [], kcal: 300, minutes: 15, materials: [{ name: '', amount: '' }], steps: [''], tips: [''], status: true })
// 加载口味和场景选项
async function loadDict() { const d = await getPublicDictionaries(); dict.flavors = d.flavors || []; dict.scenes = d.scenes || [] }
// 加载当前页列表数据
async function load() { loading.value = true; try { const r = await getAdminDishes({ keyword: keyword.value.trim() || undefined, page: page.value, pageSize: pageSize.value }); rows.value = (r.items || []).map(normalizeDish); total.value = r.total || 0 } finally { loading.value = false } }
// 监听状态变化并刷新数据
watch(page, load); onMounted(() => { loadDict(); load() })
// 打开新增弹窗并初始化表单
function add() { form.value = empty(); dialog.value = true }
// 打开编辑弹窗并回填当前行数据
function edit(row) { form.value = { id: row.id, name: row.name, icon: row.icon || ICON_OPTIONS[0], imageUrl: row.imagePath || '', flavor: row.flavor || '', scenes: [...(row.scenes || [])], kcal: row.kcal, minutes: row.minutes, materials: (row.materialItems && row.materialItems.length ? row.materialItems.map(m => ({ name: m.name || '', amount: m.amount || '' })) : [{ name: '', amount: '' }]), steps: (row.steps || []).length ? [...row.steps] : [''], tips: (row.tips || []).length ? [...row.tips] : [''], status: row.isOnShelf !== false }; dialog.value = true }
// 校验并保存表单（新增或编辑）
async function save() { if (!form.value.name.trim()) return ElMessage.warning('请填写菜品名称'); if (!form.value.flavor) return ElMessage.warning('请选择口味'); if (!form.value.scenes.length) return ElMessage.warning('请选择场景'); if (!form.value.materials.some(m => m.name.trim())) return ElMessage.warning('至少填写一种食材'); if (!form.value.steps.some(s => s.trim())) return ElMessage.warning('至少填写一个步骤'); try { const payload = dishPayload(form.value); if (form.value.id) await updateAdminDish(form.value.id, payload); else await createAdminDish(payload); ElMessage.success('已保存'); dialog.value = false; load() } catch (e) { ElMessage.error(e.message || '保存失败') } }
// 切换上架/启用状态
async function toggle(row) { const v = !row.isOnShelf; try { await setAdminDishStatus(row.id, v); row.isOnShelf = v; ElMessage.success('已更新') } catch (e) { ElMessage.error(e.message || '操作失败') } }
// 确认后删除当前项
async function remove(row) { try { await ElMessageBox.confirm('确定删除「' + row.name + '」吗？相关点赞/收藏/浏览记录会一并删除。', '删除菜品', { type: 'warning' }); await deleteAdminDish(row.id); ElMessage.success('已删除'); load() } catch (e) { if (e === 'cancel' || e === 'close') return; ElMessage.error(e.message || '删除失败') } }
</script>
<template>
<div class="page">
  <h2>菜品管理</h2>
  <div class="toolbar"><el-input v-model="keyword" placeholder="搜索菜品名称" clearable style="width:240px" @keyup.enter="load"/><el-button @click="load">搜索</el-button><span style="flex:1"/><el-button type="primary" @click="add">新增菜品</el-button></div>
  <el-table :data="rows" v-loading="loading" border>
    <el-table-column prop="id" label="编号" width="70"/><el-table-column label="菜品" min-width="150"><template #default="{row}"><img :src="row.imageUrl" class="ico"/>{{ row.name }}</template></el-table-column>
    <el-table-column prop="flavor" label="口味" width="90"/><el-table-column label="场景" min-width="140"><template #default="{row}">{{ (row.scenes||[]).join('、') }}</template></el-table-column>
    <el-table-column prop="kcal" label="热量" width="80"/><el-table-column prop="minutes" label="耗时(分)" width="90"/>
    <el-table-column label="上架" width="90"><template #default="{row}"><el-switch :model-value="row.isOnShelf" @change="toggle(row)"/></template></el-table-column>
    <el-table-column label="操作" width="130"><template #default="{row}"><el-button link type="primary" @click="edit(row)">编辑</el-button><el-button link type="danger" @click="remove(row)">删除</el-button></template></el-table-column>
  </el-table>
  <el-pagination v-model:current-page="page" :total="total" :page-size="pageSize" layout="total, prev, pager, next"/>
  <el-dialog v-model="dialog" :title="form.id?'编辑菜品':'新增菜品'" width="680px">
    <el-form label-width="90px">
      <el-form-item label="菜品名称" required><el-input v-model="form.name" maxlength="30"/></el-form-item>
      <el-form-item label="图标"><div class="icons"><button v-for="ic in ICON_OPTIONS" :key="ic" type="button" class="ic-btn" :class="{on:form.icon===ic}" @click="form.icon=ic"><img :src="ic"/></button></div></el-form-item>
      <el-form-item label="菜品图片"><ImageUploader v-model="form.imageUrl"/></el-form-item>
      <el-form-item label="口味" required><el-select v-model="form.flavor" style="width:200px"><el-option v-for="f in dict.flavors" :key="f.name" :label="f.name" :value="f.name"/></el-select></el-form-item>
      <el-form-item label="场景" required><el-select v-model="form.scenes" multiple style="width:100%"><el-option v-for="s in dict.scenes" :key="s.name" :label="s.name" :value="s.name"/></el-select></el-form-item>
      <el-form-item label="热量/耗时"><div class="row2"><el-input-number v-model="form.kcal" :min="0" :max="5000"/><el-input-number v-model="form.minutes" :min="1" :max="600"/></div></el-form-item>
      <el-form-item label="所需食材" required><div class="list"><div v-for="(m,i) in form.materials" :key="i" class="line"><el-input v-model="m.name" placeholder="食材名称"/><el-input v-model="m.amount" placeholder="用量"/><el-button link type="danger" :disabled="form.materials.length<=1" @click="form.materials.splice(i,1)">删除</el-button></div><el-button size="small" @click="form.materials.push({name:'',amount:''})">+ 添加食材</el-button></div></el-form-item>
      <el-form-item label="烹饪步骤" required><div class="list"><div v-for="(s,i) in form.steps" :key="i" class="line"><span>{{ i+1 }}</span><el-input v-model="form.steps[i]" type="textarea" :autosize="{minRows:1,maxRows:4}"/><el-button link type="danger" :disabled="form.steps.length<=1" @click="form.steps.splice(i,1)">删除</el-button></div><el-button size="small" @click="form.steps.push('')">+ 添加步骤</el-button></div></el-form-item>
      <el-form-item label="小贴士"><div class="list"><div v-for="(t,i) in form.tips" :key="i" class="line"><el-input v-model="form.tips[i]"/><el-button link type="danger" :disabled="form.tips.length<=1" @click="form.tips.splice(i,1)">删除</el-button></div><el-button size="small" @click="form.tips.push('')">+ 添加小贴士</el-button></div></el-form-item>
      <el-form-item label="上架"><el-switch v-model="form.status"/></el-form-item>
    </el-form>
    <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">保存</el-button></template>
  </el-dialog>
</div></template>
<style scoped>.page{display:flex;flex-direction:column;gap:10px}.toolbar{display:flex;gap:10px;align-items:center}.ico{width:24px;height:24px;vertical-align:middle;margin-right:6px}.icons{display:flex;flex-wrap:wrap;gap:6px}.ic-btn{width:38px;height:38px;border:1px solid #ddd;border-radius:8px;background:transparent;cursor:pointer;padding:4px}.ic-btn.on{border-color:var(--el-color-primary);background:rgba(245,165,36,.15)}.ic-btn img{width:26px;height:26px}.row2{display:flex;gap:12px}.line{display:flex;gap:8px;align-items:center;margin-bottom:6px}.list{width:100%}</style>
