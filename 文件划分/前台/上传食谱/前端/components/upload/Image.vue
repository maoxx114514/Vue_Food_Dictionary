<!-- [文件说明] 前台图片上传组件（选择、上传、预览、移除） -->

<template>
    <div class="uploader">
        <!-- 已上传时显示预览 -->
        <img v-if="modelValue" :src="assetUrl(modelValue)" class="preview" alt="菜品图片" />
        <div class="btns">
            <el-button :loading="uploading" @click="choose">{{ modelValue ? '更换图片' : '选择图片' }}</el-button>
            <el-button v-if="modelValue" link type="danger" @click="remove">移除图片</el-button>
        </div>
        <span class="hint">支持 jpg / png / webp，单张不超过 5MB；不上传时显示图标</span>
        <input ref="inputRef" class="file" type="file" accept="image/jpeg,image/png,image/webp" @change="onFileChange" />
    </div>
</template>

<script setup>
// 通用图片上传组件：选择本地图片 → 调后端上传接口 → 回填图片地址
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { uploadApi } from '../../api/upload.js'
import { assetUrl } from '../../utils/format.js'

// 组件属性
const props = defineProps({
    modelValue: { type: String, default: '' }
})
// 组件事件
const emit = defineEmits(['update:modelValue'])

// 图片上传中状态
const uploading = ref(false)
// 隐藏的文件选择框引用
const inputRef = ref(null)

// 触发文件选择
function choose() {
    inputRef.value?.click()
}

// 前端先做简单校验，后端还会再校验一次
// 校验并上传选中的图片
function onFileChange(event) {
    const file = event.target.files?.[0]
    event.target.value = '' // 允许再次选择同一个文件
    if (!file) return
    const allowTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowTypes.includes(file.type)) {
        ElMessage.warning('只支持 jpg / jpeg / png / webp 格式的图片')
        return
    }
    if (file.size > 5 * 1024 * 1024) {
        ElMessage.warning('图片大小不能超过 5MB')
        return
    }
    doUpload(file)
}

// 上传原图，不做压缩
// 发送上传请求并更新图片地址
async function doUpload(file) {
    uploading.value = true
    try {
        const res = await uploadApi.image(file)
        emit('update:modelValue', res.url || '')
        ElMessage.success('图片上传成功')
    } catch (err) {
        ElMessage.error(err.message || '图片上传失败')
    } finally {
        uploading.value = false
    }
}

// 确认后删除当前项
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
    border-radius: 8px;
    border: 2px solid var(--arc-paper);
    background: #EFFAFF;
    box-shadow: 0 0 0 1px var(--arc-line-strong), 3px 3px 0 rgba(25, 83, 145, .12);
}
.btns {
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
