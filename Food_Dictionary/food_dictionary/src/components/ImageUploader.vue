<script setup>
/* ===================================================================
   ImageUploader.vue —— 菜品/食谱图片上传
   - 先在浏览器里压缩成 webp 展示图，再通过 multipart/form-data 上传到后端
   - v-model 绑定后端返回的图片地址（完整 URL，如 http://localhost:3000/uploads/...）
   - 提交食谱/保存菜品时再还原成 /uploads/... 相对路径存入数据库
   =================================================================== */
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { readImageFile } from '../utils/image.js'
import { uploadImage } from '../api/upload.js'
import { assetUrl } from '../utils/url.js'
import { useSettingsStore } from '../stores/settings.js'
import EmojiIcon from './EmojiIcon.vue'

const props = defineProps({
    modelValue: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const settings = useSettingsStore()
const fileInput = ref()
const reading = ref(false)

const uploadLimit = computed(() => Number(settings.uploadLimit) > 0 ? Number(settings.uploadLimit) : 10)

function dataUrlToFile(dataUrl, filename = 'image.webp') {
    const [meta, base64] = dataUrl.split(',')
    const mime = /data:(.*?);base64/.exec(meta)?.[1] || 'image/webp'
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return new File([bytes], filename, { type: mime })
}

async function onFileChange(event) {
    const file = event.target.files?.[0]
    // 清空 input，保证同一张图片也能再次选择触发 change
    event.target.value = ''
    if (!file) return

    reading.value = true
    try {
        const { dataUrl } = await readImageFile(file, { maxFileMb: uploadLimit.value })
        const compressed = dataUrlToFile(dataUrl, 'upload.webp')
        const res = await uploadImage(compressed)
        emit('update:modelValue', assetUrl(res?.url || res?.image || ''))
        ElMessage.success('图片已上传（已自动压缩）')
    } catch (err) {
        ElMessage.warning(err?.message || '图片处理失败，请重试')
    } finally {
        reading.value = false
    }
}

function openPicker() {
    if (reading.value) return
    fileInput.value?.click()
}

function removeImage() {
    emit('update:modelValue', '')
}
</script>

<template>
    <div class="image-uploader">
        <div class="uploader-preview" :class="{ 'has-image': !!modelValue }">
            <img v-if="modelValue" :src="modelValue" alt="菜品图片预览" />
            <div v-else class="uploader-empty">
                <EmojiIcon class="uploader-empty-icon" name="🖼️" :size="30" />
                <span>还没有添加图片</span>
            </div>
        </div>

        <div class="uploader-side">
            <div class="uploader-actions">
                <input ref="fileInput" class="file-hidden" type="file"
                    accept="image/jpeg,image/png,image/webp" @change="onFileChange" />
                <el-button type="primary" round :loading="reading" @click="openPicker">
                    {{ modelValue ? '更换图片' : '添加图片' }}
                </el-button>
                <el-button v-if="modelValue" round plain :disabled="reading" @click="removeImage">
                    移除图片
                </el-button>
            </div>
            <p class="uploader-hint">
                支持 jpg / png / webp，单张不超过 {{ uploadLimit }}MB；会自动压缩成展示图并上传到服务器，
                留空则前台显示所选图标。
            </p>
        </div>
    </div>
</template>

<style scoped>
.image-uploader {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    width: 100%;
}

.uploader-preview {
    flex: 0 0 200px;
    width: 200px;
    height: 120px;
    border-radius: 12px;
    overflow: hidden;
    border: 1px dashed var(--el-border-color);
    background: var(--el-fill-color-light);
    display: flex;
    align-items: center;
    justify-content: center;
}

.uploader-preview.has-image {
    border-style: solid;
    border-color: var(--el-border-color-light);
}

.uploader-preview img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.uploader-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
}

.uploader-empty-icon {
    display: block;
}

.uploader-side {
    flex: 1;
    min-width: 0;
    padding-top: 4px;
}

.uploader-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

.uploader-actions :deep(.el-button + .el-button) {
    margin-left: 0;
}

.uploader-hint {
    margin: 10px 0 0;
    font-size: 12px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
}

.file-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
}

@media (max-width: 520px) {
    .image-uploader {
        gap: 10px;
    }

    .uploader-preview {
        flex-basis: 150px;
        width: 150px;
        height: 96px;
    }
}
</style>
