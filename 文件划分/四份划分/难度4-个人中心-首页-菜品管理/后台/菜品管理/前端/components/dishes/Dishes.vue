<!-- [文件说明] 菜品管理页：加载菜品列表，处理搜索、分页、新增、编辑、上下架、删除和导出。 -->

<template>
    <div class="page">
        <h2 class="page-title">菜品管理</h2>

        <div class="panel">
            <div class="toolbar">
                <el-input v-model="keyword" placeholder="搜索菜品名称" clearable style="width: 240px"
                    @keyup.enter="load" />
                <el-button @click="load">搜索</el-button>
                <span class="spacer" />
                <el-button :loading="exporting" @click="exportTable">导出表格</el-button>
                <el-button type="primary" @click="add">新增菜品</el-button>
            </div>

            <!-- 菜品表格放在子组件里，事件交回本页面处理 -->
            <DishTable :rows="rows" :loading="loading"
                @edit="edit" @remove="remove" @toggle-status="toggle" />

            <div class="pager">
                <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total"
                    layout="total, prev, pager, next" />
            </div>
        </div>

        <!-- 新增/编辑弹窗放在子组件里，保存时由本页面检查并请求接口 -->
        <DishForm v-model:visible="dialogVisible" :form="form"
            :flavor-options="flavorOptions" :scene-options="sceneOptions" @save="save" />
    </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
    createDish,
    deleteDish,
    getDictionaries,
    getDishes,
    setDishStatus,
    updateDish
} from '../../api/index.js'
import { ICON_OPTIONS, dishPayload, normalizeDish } from '../../utils/index.js'
import DishForm from './Dish_Form.vue'
import DishTable from './Dish_Table.vue'

// 当前页的菜品、总条数、页码和搜索文字
const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 8
const keyword = ref('')

// 加载状态：列表加载中、导出进行中
const loading = ref(false)
const exporting = ref(false)

// 新增/编辑菜品弹窗是否显示，以及弹窗里的表单
const dialogVisible = ref(false)

// 口味和场景下拉框的可选项
const flavorOptions = ref([])
const sceneOptions = ref([])

// 新增菜品时使用的空白表单
function emptyForm() {
    return {
        id: null,
        name: '',
        icon: ICON_OPTIONS[0],
        imageUrl: '',
        flavor: '',
        scenes: [],
        kcal: 300,
        minutes: 15,
        materials: [{ name: '', amount: '' }],
        steps: [''],
        tips: [''],
        status: true
    }
}

// 页面刚打开时，先准备一份空白表单，避免弹窗还没打开时字段是空的
const form = ref(emptyForm())

// 把列表里的一行菜品整理成编辑表单需要的格式
function toForm(row) {
    // 食材：后端返回 materialItems，没有时先放一行空白输入框
    let materials = [{ name: '', amount: '' }]
    if (row.materialItems && row.materialItems.length) {
        materials = row.materialItems.map((item) => ({
            name: item.name || '',
            amount: item.amount || ''
        }))
    }

    // 步骤：没有步骤时先放一行空白输入框
    let steps = ['']
    if (row.steps && row.steps.length) {
        steps = [...row.steps]
    }

    // 小贴士：没有小贴士时先放一行空白输入框
    let tips = ['']
    if (row.tips && row.tips.length) {
        tips = [...row.tips]
    }

    // 热量和耗时没有值时，用默认数字
    const kcal = row.kcal === null || row.kcal === undefined ? 300 : row.kcal
    const minutes = row.minutes === null || row.minutes === undefined ? 15 : row.minutes

    return {
        id: row.id,
        name: row.name || '',
        icon: row.icon || ICON_OPTIONS[0],
        imageUrl: row.imagePath || '',
        flavor: row.flavor || '',
        scenes: [...(row.scenes || [])],
        kcal,
        minutes,
        materials,
        steps,
        tips,
        status: row.isOnShelf !== false
    }
}

// 读取口味和场景选项，供新增/编辑弹窗的下拉框使用
async function loadDict() {
    const data = await getDictionaries()
    flavorOptions.value = data.flavors || []
    sceneOptions.value = data.scenes || []
}

// 按当前页码和搜索文字，从后端加载菜品列表
async function load() {
    loading.value = true
    try {
        const data = await getDishes({
            keyword: keyword.value.trim() || undefined,
            page: page.value,
            pageSize
        })
        rows.value = (data.items || []).map(normalizeDish)
        total.value = data.total || 0
    } catch (err) {
        ElMessage.error(err?.message || '菜品加载失败')
    } finally {
        loading.value = false
    }
}

// 打开“新增菜品”弹窗，并放入一份空白表单
function add() {
    form.value = emptyForm()
    dialogVisible.value = true
}

// 打开“编辑菜品”弹窗，并把当前行的数据复制进表单
function edit(row) {
    form.value = toForm(row)
    dialogVisible.value = true
}

// 检查表单，然后调用新增或修改接口
async function save() {
    if (!form.value.name.trim()) {
        ElMessage.warning('请填写菜品名称')
        return
    }
    if (!form.value.flavor) {
        ElMessage.warning('请选择口味')
        return
    }

    if (!form.value.scenes.length) {
        ElMessage.warning('请选择场景')
        return
    }

    // some 表示“只要数组里有一项满足条件，结果就是 true”
    if (!form.value.materials.some((item) => item.name.trim())) {
        ElMessage.warning('至少填写一种食材')
        return
    }
    if (!form.value.steps.some((step) => step.trim())) {
        ElMessage.warning('至少填写一个步骤')
        return
    }

    try {
        const payload = dishPayload(form.value)
        if (form.value.id) {
            await updateDish(form.value.id, payload)
        } else {
            await createDish(payload)
        }
        ElMessage.success('已保存')
        dialogVisible.value = false
        load()
    } catch (err) {
        ElMessage.error(err?.message || '保存失败')
    }
}

// 切换菜品上架状态；接口成功后再改变页面里的开关
async function toggle(row) {
    const nextStatus = !row.isOnShelf
    try {
        await setDishStatus(row.id, nextStatus)
        row.isOnShelf = nextStatus
        ElMessage.success('已更新')
    } catch (err) {
        ElMessage.error(err?.message || '操作失败')
    }
}

// 确认后删除菜品
async function remove(row) {
    try {
        await ElMessageBox.confirm(
            `确定删除「${row.name}」吗？相关点赞、收藏和浏览记录会一并删除。`,
            '删除菜品',
            { type: 'warning' }
        )
        await deleteDish(row.id)
        ElMessage.success('已删除')
        load()
    } catch (err) {
        // 点“取消”或右上角关闭时，Element Plus 会抛出 cancel / close，不属于错误
        if (err === 'cancel' || err === 'close') return
        ElMessage.error(err?.message || '删除失败')
    }
}

// 把表格中的一个单元格转成 CSV 内容，内容里的双引号要写成两个双引号
function csvCell(value) {
    // 空值按空文字处理，其他值统一转成文字
    const text = value === null || value === undefined ? '' : String(value)
    return `"${text.replace(/"/g, '""')}"`
}

// 导出当前搜索条件下的全部菜品；会一页一页把数据取完，避免只导出当前页
async function exportTable() {
    if (exporting.value) return
    exporting.value = true
    try {
        const allDishes = []
        let currentPage = 1
        let totalCount = 0

        while (true) {
            const data = await getDishes({
                keyword: keyword.value.trim() || undefined,
                page: currentPage,
                pageSize: 100
            })
            const items = data.items || []
            allDishes.push(...items)
            totalCount = Number(data.total || 0)

            // 没有数据，或者已经取够了，就结束循环
            if (!items.length || allDishes.length >= totalCount) break
            currentPage += 1
        }

        if (!allDishes.length) {
            ElMessage.warning('没有可导出的菜品')
            return
        }

        const header = ['编号', '名称', '口味', '场景', '热量', '耗时']
        const csvRows = allDishes.map((item) => [
            item.id,
            item.name,
            item.flavor,
            (item.scenes || []).join('、'),
            item.kcal,
            item.minutes
        ])

        const csvText = [header, ...csvRows]
            .map((row) => row.map(csvCell).join(','))
            .join('\r\n')

        // \uFEFF 是 BOM，Windows 版 Excel 打开中文 CSV 时不会乱码
        const blob = new Blob(['\uFEFF' + csvText], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = '菜品列表.csv'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        setTimeout(() => URL.revokeObjectURL(url), 0)
        ElMessage.success(`已导出 ${allDishes.length} 条菜品`)
    } catch (err) {
        ElMessage.error(err?.message || '导出失败')
    } finally {
        exporting.value = false
    }
}

// 页码变化时重新加载；进入页面时同时加载下拉选项和第一页菜品
watch(page, load)
onMounted(() => {
    loadDict()
    load()
})
</script>
