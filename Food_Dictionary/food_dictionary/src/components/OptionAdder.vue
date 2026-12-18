<script setup>
/* ===================================================================
   OptionAdder.vue —— 自定义选项小控件（上传食谱表单里的「＋ 自定义」）
   用法：<OptionAdder dimension="flavors" @added="(name) => ..." />
   - 点击后展开输入框，回车或点确定提交给字典 store
   - 新选项状态为 pending（待审核），当前表单会立即选中它
   - 菜品类型（dishTypes）多一个「推荐角色」下拉，决定它在智能推荐里
     算主食 / 荤菜 / 素菜 / 汤品 / 甜品 / 其他
   =================================================================== */
import { ref, computed, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { useDictionaryStore } from '../stores/dictionary.js'
import { useUserStore } from '../stores/user.js'
import { DICTIONARY_DIMENSIONS, SLOT_OPTIONS } from '../data/dictionary.js'

const props = defineProps({
    dimension: { type: String, required: true }
})
const emit = defineEmits(['added'])

const dictStore = useDictionaryStore()
const userStore = useUserStore()

const open = ref(false)
const name = ref('')
const desc = ref('')
const slot = ref('other')
const submitting = ref(false)
const nameInput = ref()

const placeholders = {
    categories: '如：一人食',
    flavors: '如：麻辣',
    dishTypes: '如：卤味',
    ingredients: '如：海鲜',
    scenes: '如：聚会'
}

const placeholder = computed(() => placeholders[props.dimension] || '输入自定义选项')

function start() {
    name.value = ''
    desc.value = ''
    slot.value = 'other'
    open.value = true
    nextTick(() => nameInput.value?.focus())
}

function cancel() {
    open.value = false
    name.value = ''
    desc.value = ''
    slot.value = 'other'
}

async function confirm() {
    if (submitting.value) return
    const value = name.value.trim()
    if (!value) {
        ElMessage.warning('请输入选项名称')
        return
    }
    const existing = dictStore.items(props.dimension).find((i) => i.name === value)
    if (existing && existing.status === 'approved') {
        emit('added', existing.name)
        ElMessage.info(`已选择已有选项「${existing.name}」`)
        cancel()
        return
    }
    if (existing && existing.status === 'pending') {
        ElMessage.info(`「${existing.name}」已提交，等待管理员审核通过`)
        return
    }

    submitting.value = true
    try {
        const result = await dictStore.addPending(props.dimension, value, {
            createdBy: userStore.profile?.username || userStore.profile?.nickname || '前台用户',
            slot: slot.value,
            desc: desc.value
        })
        if (!result.ok) {
            ElMessage.warning(result.message)
            return
        }
        ElMessage.success(result.message)
        cancel()
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <div class="option-adder" :class="{ 'is-open': open }">
        <button v-if="!open" type="button" class="adder-trigger" title="添加自定义选项（需管理员审核）"
            @click="start">
            ＋ 自定义
        </button>

        <template v-else>
            <div class="adder-panel">
                <div class="adder-row">
                    <el-input ref="nameInput" v-model="name" size="small" class="adder-input" maxlength="12"
                        :placeholder="placeholder" @keyup.enter="confirm" />
                    <el-select v-if="dimension === 'dishTypes'" v-model="slot" size="small" class="adder-slot"
                        placeholder="推荐角色">
                        <el-option v-for="s in SLOT_OPTIONS" :key="s.value" :label="s.label" :value="s.value" />
                    </el-select>
                    <el-button type="primary" size="small" round :loading="submitting" @click="confirm">确定</el-button>
                    <el-button size="small" round @click="cancel">取消</el-button>
                </div>
                <el-input v-model="desc" size="small" class="adder-desc" maxlength="100" clearable
                    placeholder="说明（可选），如：适合一个人吃的套餐" @keyup.enter="confirm" />
            </div>
            <div class="adder-hint">
                {{ dimension === 'dishTypes'
                    ? '新类型会提交给后台「待审核」，推荐角色决定它在智能推荐里算哪一类；管理员审核通过后才能用于提交食谱'
                    : '新选项会提交给后台「待审核」，管理员审核通过后才能用于提交食谱，并在筛选 / 推荐里生效' }}
            </div>
        </template>
    </div>
</template>

<style scoped>
.option-adder {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    align-self: flex-start;
    flex: 0 1 auto;
    gap: 4px;
    max-width: 100%;
}

.adder-trigger {
    height: auto;
    padding: 6px 14px;
    border: 1.5px dashed #D9C7AE;
    border-radius: 999px;
    background: #FFFDF9;
    color: #6B5F52;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    cursor: pointer;
    transition: border-color .15s ease, background .15s ease, color .15s ease;
}

.adder-trigger:hover {
    border-color: #2F5D3A;
    background: #F3F8EC;
    color: #2F5D3A;
}

.adder-panel {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 6px;
    border: 1px solid #EADFD0;
    border-radius: 12px;
    background: #FFFDF9;
    max-width: 100%;
}

.adder-row {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    max-width: 100%;
}

.adder-input {
    width: 138px;
}

.adder-slot {
    width: 104px;
}

.adder-desc {
    flex: 1 1 100%;
    width: 100%;
}

.adder-panel :deep(.el-button) {
    margin-left: 0;
}

.adder-hint {
    max-width: 320px;
    font-size: 11.5px;
    line-height: 1.5;
    color: #A99C8C;
}

@media (max-width: 520px) {
    .adder-panel {
        width: 100%;
        box-sizing: border-box;
    }

    .adder-row {
        width: 100%;
    }

    .adder-input {
        flex: 1 1 120px;
        width: auto;
    }
}
</style>
