<!-- [文件说明] 菜品图片上传组件：选择本地图片，检查格式和大小后上传，并把图片地址交给父组件。 -->

<template>
    <div class="uploader">
        <!-- 有图片地址时才显示预览图 -->
        <img v-if="props.modelValue" :src="assetUrl(props.modelValue)" class="preview" alt="菜品图片" />

        <div class="buttons">
            <el-button :loading="uploading" @click="choose">
                {{ props.modelValue ? '更换图片' : '选择图片' }}
            </el-button>
            <el-button v-if="props.modelValue" link type="danger" @click="remove">移除图片</el-button>
        </div>

        <span class="hint">支持 jpg / png / webp，单张不超过 5MB；不上传时显示图标</span>
        <input ref="fileInput" class="file" type="file" accept="image/jpeg,image/png,image/webp"
            @change="onFileChange" />
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { uploadImage } from '../../api/index.js'
import { assetUrl } from '../../utils/index.js'

const props = defineProps({
    // 当前图片地址，由父组件通过 v-model 绑定进来
    modelValue: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

// true 表示图片正在上传
const uploading = ref(false)

// 真正的文件选择框，在页面上是隐藏的，点按钮时才去触发它
const fileInput = ref(null)

// 点击“选择图片”按钮时，打开系统的文件选择窗口
function choose() {
    fileInput.value?.click()
}

// 选好文件后，先检查格式和大小，再上传到后端
async function onFileChange(event) {
    const file = event.target.files?.[0]
    // 清空选择，保证下一次还能重复选择同一个文件
    event.target.value = ''
    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
        ElMessage.warning('只支持 jpg / jpeg / png / webp 格式的图片')
        return
    }
    if (file.size > 5 * 1024 * 1024) {
        ElMessage.warning('图片大小不能超过 5MB')
        return
    }

    uploading.value = true
    try {
        const data = await uploadImage(file)
        // 把后端返回的图片地址交给父组件，父组件再填进菜品表单
        emit('update:modelValue', data.url || '')
        ElMessage.success('图片上传成功')
    } catch (err) {
        ElMessage.error(err?.message || '图片上传失败')
    } finally {
        uploading.value = false
    }
}

// 移除当前图片，表单会回到“只显示图标”的状态
function remove() {
    emit('update:modelValue', '')
}
</script>

<style scoped>
.uploader {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
}

.preview {
    width: 96px;
    height: 72px;
    object-fit: cover;
    border: 2px solid var(--arc-paper);
    border-radius: 8px;
    background: #EFFAFF;
    box-shadow: 0 0 0 1px var(--arc-line-strong), 3px 3px 0 rgba(25, 83, 145, .12);
}

.buttons {
    display: flex;
    align-items: center;
    gap: 4px;
}

.hint {
    width: 100%;
    font-size: 12px;
    color: var(--arc-muted);
}

.file {
    display: none;
}
</style>
