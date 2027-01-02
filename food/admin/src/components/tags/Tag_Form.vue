<!-- [文件说明] 标签表单弹窗：填写标签名称、说明和排序，新增和编辑共用。 -->

<template>
    <el-dialog :model-value="props.visible"
        :title="(props.form.id ? '编辑' : '新增') + props.dimensionLabel" width="420px"
        @update:model-value="setVisible">
        <el-form label-width="70px">
            <el-form-item label="名称" required>
                <el-input v-model="props.form.name" maxlength="20" />
            </el-form-item>
            <el-form-item label="说明">
                <el-input v-model="props.form.description" type="textarea" maxlength="100" />
            </el-form-item>
            <el-form-item label="排序">
                <el-input-number v-model="props.form.sort" :min="0" />
            </el-form-item>
        </el-form>

        <template #footer>
            <el-button @click="close">取消</el-button>
            <el-button type="primary" @click="save">保存</el-button>
        </template>
    </el-dialog>
</template>

<script setup>
const props = defineProps({
    // 弹窗是否显示，由父组件控制
    visible: { type: Boolean, default: false },
    // 标签表单对象，包含 id、name、description、sort
    form: { type: Object, required: true },
    // 当前分类的中文名，例如“口味”或“场景”
    dimensionLabel: { type: String, default: '' }
})

// 关闭弹窗和保存表单都要通知父组件
const emit = defineEmits(['update:visible', 'save'])

// el-dialog 关闭时会传出新的显示状态，这里原样交给父组件
function setVisible(value) {
    emit('update:visible', value)
}

function close() {
    emit('update:visible', false)
}

function save() {
    emit('save')
}
</script>
