<!-- [文件说明] 新增或编辑菜品时的弹窗表单：填写菜名、图标、图片、口味、场景、食材和步骤。 -->

<template>
    <el-dialog :model-value="props.visible" :title="props.form.id ? '编辑菜品' : '新增菜品'" width="720px"
        @update:model-value="setVisible">
        <el-form label-width="90px">
            <el-form-item label="菜品名称" required>
                <el-input v-model="props.form.name" maxlength="30" />
            </el-form-item>

            <el-form-item label="图标">
                <div class="icon-list">
                    <!-- 每个图标是一个按钮；选中时加上 active 类，显示高亮边框 -->
                    <button v-for="icon in ICON_OPTIONS" :key="icon" type="button" class="icon-button"
                        :class="{ active: props.form.icon === icon }" @click="props.form.icon = icon">
                        <img :src="icon" alt="菜品图标" />
                    </button>
                </div>
            </el-form-item>

            <el-form-item label="菜品图片">
                <ImageUpload v-model="props.form.imageUrl" />
            </el-form-item>

            <el-form-item label="口味" required>
                <el-select v-model="props.form.flavor" style="width: 200px">
                    <el-option v-for="item in props.flavorOptions" :key="item.name" :label="item.name"
                        :value="item.name" />
                </el-select>
            </el-form-item>

            <el-form-item label="场景" required>
                <el-select v-model="props.form.scenes" multiple style="width: 100%">
                    <el-option v-for="item in props.sceneOptions" :key="item.name" :label="item.name"
                        :value="item.name" />
                </el-select>
            </el-form-item>

            <el-form-item label="热量/耗时">
                <div class="row-2">
                    <el-input-number v-model="props.form.kcal" :min="0" :max="5000" />
                    <el-input-number v-model="props.form.minutes" :min="1" :max="600" />
                </div>
            </el-form-item>

            <el-form-item label="所需食材" required>
                <div class="list">
                    <div v-for="(item, index) in props.form.materials" :key="index" class="line">
                        <el-input v-model="item.name" placeholder="食材名称" />
                        <el-input v-model="item.amount" placeholder="用量" />
                        <el-button link type="danger" :disabled="props.form.materials.length <= 1"
                            @click="props.form.materials.splice(index, 1)">删除</el-button>
                    </div>
                    <el-button size="small" @click="props.form.materials.push({ name: '', amount: '' })">
                        + 添加食材
                    </el-button>
                </div>
            </el-form-item>

            <el-form-item label="烹饪步骤" required>
                <div class="list">
                    <div v-for="(item, index) in props.form.steps" :key="index" class="line">
                        <!-- 序号从 1 开始，所以这里用 index + 1 -->
                        <span>{{ index + 1 }}</span>
                        <el-input v-model="props.form.steps[index]" type="textarea"
                            :autosize="{ minRows: 1, maxRows: 4 }" />
                        <el-button link type="danger" :disabled="props.form.steps.length <= 1"
                            @click="props.form.steps.splice(index, 1)">删除</el-button>
                    </div>
                    <el-button size="small" @click="props.form.steps.push('')">+ 添加步骤</el-button>
                </div>
            </el-form-item>

            <el-form-item label="小贴士">
                <div class="list">
                    <div v-for="(item, index) in props.form.tips" :key="index" class="line">
                        <el-input v-model="props.form.tips[index]" />
                        <el-button link type="danger" :disabled="props.form.tips.length <= 1"
                            @click="props.form.tips.splice(index, 1)">删除</el-button>
                    </div>
                    <el-button size="small" @click="props.form.tips.push('')">+ 添加小贴士</el-button>
                </div>
            </el-form-item>

            <el-form-item label="上架">
                <el-switch v-model="props.form.status" />
            </el-form-item>
        </el-form>

        <template #footer>
            <el-button @click="close">取消</el-button>
            <el-button type="primary" @click="save">保存</el-button>
        </template>
    </el-dialog>
</template>

<script setup>
import { ICON_OPTIONS } from '../../utils/index.js'
import ImageUpload from './Image_Upload.vue'

const props = defineProps({
    // 弹窗是否显示，由父组件控制
    visible: { type: Boolean, default: false },
    // 菜品表单对象，父组件已经准备好了所有字段
    form: { type: Object, required: true },
    // 口味下拉框的可选项
    flavorOptions: { type: Array, default: () => [] },
    // 场景下拉框的可选项
    sceneOptions: { type: Array, default: () => [] }
})

// 关闭弹窗和保存表单都要通知父组件
const emit = defineEmits(['update:visible', 'save'])

// 说明：form 是父组件传进来的对象，输入框会直接修改它的字段；
// 保存按钮只负责发出通知，统一由父组件检查并提交接口。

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

<style scoped>
.icon-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.icon-button {
    width: 40px;
    height: 40px;
    padding: 4px;
    background: var(--arc-paper);
    border: 1px solid var(--arc-line);
    border-radius: 8px;
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .06);
    cursor: pointer;
    transition: background .15s ease, border-color .15s ease, box-shadow .15s ease, transform .15s ease;
}

.icon-button:hover {
    border-color: #69B9FF;
    background: #EEF9FF;
    transform: translate(-1px, -1px);
}

.icon-button.active {
    background: #E3F6FF;
    border-color: var(--arc-blue);
    box-shadow: 2px 2px 0 var(--arc-yellow);
}

.icon-button img {
    display: block;
    width: 26px;
    height: 26px;
    margin: 0 auto;
}

.row-2 {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
}

.list {
    width: 100%;
}

.line {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
}
</style>
