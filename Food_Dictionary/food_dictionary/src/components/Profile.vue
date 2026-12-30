<script setup>
/* ===================================================================
   Profile.vue —— 个人中心
   功能：
   1) 修改昵称（inline 编辑，校验 1~12 个字，保存到后端）
   2) 更换头像：预设本地 SVG 头像 或 上传本地图片（压缩后上传到服务器保存）
   3) 修改用户名 / 修改密码（弹窗，均需要输入原密码）
   4) 查看「我的点赞 / 我的收藏 / 浏览记录」，浏览记录最多保留最近 10 条
   5) 管理「我的食谱」（查看审核状态、驳回原因、编辑、删除）
   数据：user store（昵称/头像/账号）+ interaction store（点赞/收藏/浏览）
   + recipe store（我的食谱），全部通过后端 /api/* 接口读写
   =================================================================== */
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage, ElMessageBox } from 'element-plus'
import DishCard from './DishCard.vue'
import DishTutorial from './DishTutorial.vue'
import { useUserStore } from '../stores/user.js'
import { useDishStore } from '../stores/dish.js'
import { useInteractionStore } from '../stores/interaction.js'
import { useRecipeStore, recipeStatusLabel } from '../stores/recipe.js'
import { useSettingsStore } from '../stores/settings.js'
import { DEFAULT_AVATAR, avatarEmojis, isImageAvatar } from '../utils/avatar.js'
import { readImageFile } from '../utils/image.js'
import { uploadImage } from '../api/upload.js'
import { assetUrl } from '../utils/url.js'
import EmojiIcon from './EmojiIcon.vue'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const dishStore = useDishStore()
const interaction = useInteractionStore()
const recipeStore = useRecipeStore()
const settings = useSettingsStore()

const { recipes } = storeToRefs(recipeStore)
const { dishes, loading } = storeToRefs(dishStore)
const { likes, favorites, history } = storeToRefs(interaction)

/* -------------------- 昵称编辑 -------------------- */
const editing = ref(false)
const nicknameDraft = ref('')

function startEditNickname() {
    nicknameDraft.value = user.profile.nickname || ''
    editing.value = true
}

function cancelEditNickname() {
    editing.value = false
    nicknameDraft.value = ''
}

const savingNickname = ref(false)

async function saveNickname() {
    const value = String(nicknameDraft.value || '').trim()
    if (value.length < 1 || value.length > 12) {
        ElMessage.warning('昵称需要 1~12 个字')
        return
    }
    if (savingNickname.value) return
    savingNickname.value = true
    try {
        const result = await user.updateProfile({ nickname: value })
        if (!result.ok) {
            ElMessage.warning(result.message)
            return
        }
        editing.value = false
        ElMessage.success('昵称已更新')
    } finally {
        savingNickname.value = false
    }
}

/* -------------------- 头像编辑 -------------------- */
const avatarDialogVisible = ref(false)
const draftAvatar = ref(DEFAULT_AVATAR)
const fileInput = ref(null)
const uploadingAvatar = ref(false)
const savingAvatar = ref(false)

function openAvatarDialog() {
    draftAvatar.value = user.profile.avatar
    avatarDialogVisible.value = true
}

function pickEmoji(emoji) {
    draftAvatar.value = emoji
}

function dataUrlToFile(dataUrl, filename = 'avatar.webp') {
    const [meta, base64] = dataUrl.split(',')
    const mime = /data:(.*?);base64/.exec(meta)?.[1] || 'image/webp'
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return new File([bytes], filename, { type: mime })
}

/* 选择本地图片：先压缩，再上传到服务器，返回的地址作为预览 */
async function onFileChange(event) {
    const file = event.target.files && event.target.files[0]
    event.target.value = '' // 清空，方便重复选择同一个文件

    if (!file) return
    if (uploadingAvatar.value) return
    uploadingAvatar.value = true
    try {
        const { dataUrl } = await readImageFile(file, {
            maxFileMb: Number(settings.uploadLimit) > 0 ? Number(settings.uploadLimit) : 10
        })
        const res = await uploadImage(dataUrlToFile(dataUrl))
        draftAvatar.value = assetUrl(res?.url || res?.image || '')
        ElMessage.success('头像图片已上传')
    } catch (err) {
        ElMessage.warning(err?.message || '图片上传失败，请重试')
    } finally {
        uploadingAvatar.value = false
    }
}

async function saveAvatar() {
    if (savingAvatar.value) return
    savingAvatar.value = true
    try {
        const result = await user.updateProfile({ avatar: draftAvatar.value })
        if (!result.ok) {
            ElMessage.warning(result.message)
            return
        }
        avatarDialogVisible.value = false
        ElMessage.success('头像已更新')
    } finally {
        savingAvatar.value = false
    }
}

/* -------------------- 修改用户名 / 修改密码 -------------------- */
const usernameDialogVisible = ref(false)
const submittingUsername = ref(false)
const usernameFormRef = ref(null)
const usernameForm = reactive({
    newUsername: '',
    currentPassword: ''
})
const usernameRules = {
    newUsername: [{ required: true, message: '请输入新用户名', trigger: 'blur' }],
    currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }]
}

function openUsernameDialog() {
    usernameForm.newUsername = ''
    usernameForm.currentPassword = ''
    usernameDialogVisible.value = true
    nextTick(() => usernameFormRef.value?.clearValidate())
}

function onUsernameDialogClosed() {
    usernameFormRef.value?.resetFields()
}

async function submitUsernameChange() {
    const valid = await usernameFormRef.value.validate().catch(() => false)
    if (!valid) return

    if (submittingUsername.value) return
    submittingUsername.value = true
    try {
        const result = await user.renameUsername(usernameForm.newUsername, usernameForm.currentPassword)
        if (!result.ok) {
            ElMessage.warning(result.message)
            return
        }
        usernameDialogVisible.value = false
        ElMessage.success(`用户名已修改为「${user.profile.username}」`)
    } finally {
        submittingUsername.value = false
    }
}

const passwordDialogVisible = ref(false)
const submittingPassword = ref(false)
const passwordFormRef = ref(null)
const passwordForm = reactive({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
})
const passwordRules = {
    currentPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
    newPassword: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, message: '新密码太短了，至少需要 6 位', trigger: 'blur' }
    ],
    confirmPassword: [{ required: true, message: '请再次输入新密码', trigger: 'blur' }]
}

function openPasswordDialog() {
    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    passwordDialogVisible.value = true
    nextTick(() => passwordFormRef.value?.clearValidate())
}

function onPasswordDialogClosed() {
    passwordFormRef.value?.resetFields()
}

async function submitPasswordChange() {
    const valid = await passwordFormRef.value.validate().catch(() => false)
    if (!valid) return

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        ElMessage.warning('两次输入的新密码不一致')
        return
    }
    if (submittingPassword.value) return
    submittingPassword.value = true
    try {
        const result = await user.changePassword(
            passwordForm.currentPassword,
            passwordForm.newPassword,
            passwordForm.confirmPassword
        )
        if (!result.ok) {
            ElMessage.warning(result.message)
            return
        }
        passwordDialogVisible.value = false
        ElMessage.success('密码已修改，下次登录请使用新密码')
    } finally {
        submittingPassword.value = false
    }
}

/* -------------------- 列表：点赞 / 收藏 / 浏览记录 / 我的食谱 -------------------- */
const tab = ref('likes')

/* 点赞 / 收藏列表：后端直接返回菜品对象，按最新的在最前面 */
const likedDishes = computed(() => likes.value.filter(Boolean))
const favoriteDishes = computed(() => favorites.value.filter(Boolean))
const historyItems = computed(() =>
    history.value
        .map((item) => ({ ...item, dish: item.dish }))
        .filter((item) => item.dish)
)

const likeTotal = computed(() => likedDishes.value.length)
const favoriteTotal = computed(() => favoriteDishes.value.length)
const historyTotal = computed(() => historyItems.value.length)

/* 我上传的食谱：最新的在最前面（store 里 unshift） */
const myRecipes = computed(() =>
    [...recipes.value].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
)

const tabOptions = computed(() => [
    { label: `点赞 ${likeTotal.value}`, value: 'likes' },
    { label: `收藏 ${favoriteTotal.value}`, value: 'favorites' },
    { label: `浏览记录 ${historyTotal.value}`, value: 'history' },
    { label: `我的食谱 ${myRecipes.value.length}`, value: 'recipes' }
])

const activeDishes = computed(() => {
    if (tab.value === 'likes') return likedDishes.value
    if (tab.value === 'favorites') return favoriteDishes.value
    if (tab.value === 'recipes') return myRecipes.value
    return historyItems.value.map((item) => item.dish)
})

const emptyDesc = computed(() => {
    if (tab.value === 'likes') return '还没有点赞过的菜品，去挑几道喜欢的吧～'
    if (tab.value === 'favorites') return '收藏夹还是空的，看到喜欢的菜记得点个收藏～'
    if (tab.value === 'recipes') return '还没有上传过食谱，试试分享你的拿手菜吧～'
    return '还没有浏览记录，点开任意菜品卡片看看做法吧～'
})

/* 从「上传食谱」或顶部「我的食谱」链接进来时，根据 ?tab= 切到对应 Tab */
const validTabs = ['likes', 'favorites', 'history', 'recipes']
function syncTabFromRoute() {
    const q = String(route.query.tab || '')
    if (validTabs.includes(q)) tab.value = q
}
watch(() => route.query.tab, syncTabFromRoute)

function goUpload() {
    router.push({ path: '/home/upload' })
}

function editRecipe(recipe) {
    router.push({ path: '/home/upload', query: { edit: recipe.id } })
}

/* 审核通过的食谱已经生成正式菜品，点赞/收藏要用菜品表的 id */
function recipeCardDish(recipe) {
    if (recipe.status === 'approved' && recipe.approvedDishId) {
        return { ...recipe, id: recipe.approvedDishId }
    }
    return recipe
}

/* 已通过审核、但对应菜品已被后台删除的食谱：标记为不可用 */
function isRecipeUnavailable(recipe) {
    return recipe.status === 'approved' && !recipe.approvedDishId
}

function statusTagType(status) {
    if (status === 'approved') return 'success'
    if (status === 'rejected') return 'danger'
    return 'warning'
}

async function removeRecipe(recipe) {
    try {
        await ElMessageBox.confirm(`确定要删除食谱「${recipe.name}」吗？删除后无法恢复。`, '删除我的食谱', {
            type: 'warning',
            confirmButtonText: '删除',
            cancelButtonText: '取消'
        })
    } catch {
        return
    }
    try {
        await recipeStore.removeRecipe(recipe.id)
        ElMessage.success('食谱已删除')
    } catch (err) {
        ElMessage.warning(err?.message || '删除失败，请稍后重试')
    }
}

/* 清空浏览记录 */
async function clearHistory() {
    try {
        await ElMessageBox.confirm('确定要清空全部浏览记录吗？', '清空浏览记录', {
            type: 'warning',
            confirmButtonText: '清空',
            cancelButtonText: '取消'
        })
    } catch {
        return
    }
    const result = await interaction.clearHistory()
    if (!result.ok) {
        ElMessage.warning(result.message || '清空失败，请稍后重试')
        return
    }
    ElMessage.success('浏览记录已清空')
}

/* -------------------- 浏览时间格式化 -------------------- */
const pad = (n) => String(n).padStart(2, '0')

function formatTime(ts) {
    const date = new Date(ts)
    if (Number.isNaN(date.getTime())) return ''

    const now = new Date()
    const diff = now.getTime() - ts
    if (diff >= 0 && diff < 60 * 1000) return '刚刚'
    if (diff >= 0 && diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`

    const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`
    const sameDay = date.getFullYear() === now.getFullYear()
        && date.getMonth() === now.getMonth()
        && date.getDate() === now.getDate()
    if (sameDay) return `今天 ${hm}`

    const sameYear = date.getFullYear() === now.getFullYear()
    if (sameYear) return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${hm}`
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${hm}`
}

/* -------------------- 烹饪教学弹窗 -------------------- */
const tutorialVisible = ref(false)
const activeDish = ref(null)

function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

onMounted(() => {
    dishStore.fetchDishes(true)
    recipeStore.load(true)
    interaction.loadForUser(true)
    syncTabFromRoute()
})
</script>

<template>
    <div class="profile-page" v-loading="loading" element-loading-text="正在加载菜品数据…"
        element-loading-background="rgba(251, 247, 241, .72)">
        <header class="page-head">
            <h2 class="page-title">个人中心</h2>
            <p class="page-desc">修改头像和昵称，查看你点赞、收藏过的菜品、最近的浏览记录（最多保留 10 条）以及上传的食谱。</p>
        </header>

        <!-- ================= 个人资料卡 ================= -->
        <section class="profile-card">
            <div class="me">
                <div class="me-avatar-wrap">
                    <el-avatar v-if="isImageAvatar(user.profile.avatar)" :size="76" class="me-avatar"
                        :src="user.profile.avatar" />
                    <el-avatar v-else :size="76" class="me-avatar">
                        <EmojiIcon :name="user.profile.avatar" :size="44" />
                    </el-avatar>
                    <button type="button" class="avatar-edit" @click="openAvatarDialog">更换头像</button>
                </div>

                <div class="me-info">
                    <template v-if="!editing">
                        <div class="me-name-row">
                            <h3 class="me-name">{{ user.profile.nickname || user.profile.username || '未登录' }}</h3>
                            <el-button link type="primary" @click="startEditNickname">编辑昵称</el-button>
                        </div>
                    </template>
                    <template v-else>
                        <div class="nick-edit">
                            <el-input v-model="nicknameDraft" class="nick-input" maxlength="12" show-word-limit
                                placeholder="输入新昵称" @keyup.enter="saveNickname" />
                            <el-button type="primary" round :loading="savingNickname" @click="saveNickname">保存</el-button>
                            <el-button round @click="cancelEditNickname">取消</el-button>
                        </div>
                    </template>
                    <div class="me-account-row">
                        <p class="me-sub">账号：{{ user.profile.username }}</p>
                        <div class="account-actions">
                            <el-button round @click="openUsernameDialog">修改用户名</el-button>
                            <el-button round @click="openPasswordDialog">修改密码</el-button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="me-stats">
                <div class="stat">
                    <b>{{ likeTotal }}</b>
                    <span>点赞</span>
                </div>
                <div class="stat">
                    <b>{{ favoriteTotal }}</b>
                    <span>收藏</span>
                </div>
                <div class="stat">
                    <b>{{ historyTotal }}</b>
                    <span>浏览记录</span>
                </div>
            </div>
        </section>

        <!-- ================= 列表切换 ================= -->
        <div class="tabs-row">
            <el-segmented v-model="tab" :options="tabOptions" class="profile-segmented" />
            <el-button v-if="tab === 'history' && historyTotal" link type="primary" @click="clearHistory">
                清空浏览记录
            </el-button>
            <el-button v-if="tab === 'recipes'" type="primary" round class="upload-entry" @click="goUpload">
                上传新食谱
            </el-button>
        </div>

        <!-- ================= 列表内容 ================= -->
        <template v-if="tab === 'recipes'">
            <div v-if="myRecipes.length" class="dish-grid">
                <div v-for="r in myRecipes" :key="r.id" class="recipe-item"
                    :class="{ 'is-unavailable': isRecipeUnavailable(r) }">
                    <div class="recipe-top">
                        <div class="recipe-meta">
                            <el-tag :type="statusTagType(r.status)" size="small" effect="light" round>
                                {{ recipeStatusLabel(r.status) }}
                            </el-tag>
                            <el-tag v-if="isRecipeUnavailable(r)" type="info" size="small" effect="light" round>
                                菜品已删除 · 不可用
                            </el-tag>
                            <span class="recipe-time">{{ formatTime(r.createdAt) }} 提交</span>
                        </div>
                        <div class="recipe-ops">
                            <button type="button" class="recipe-op" title="编辑食谱" @click="editRecipe(r)">
                                编辑
                            </button>
                            <button type="button" class="recipe-op is-danger" title="删除食谱"
                                @click="removeRecipe(r)">
                                删除
                            </button>
                        </div>
                    </div>
                    <div v-if="r.status === 'rejected' && r.rejectReason" class="recipe-reason">
                        驳回原因：{{ r.rejectReason }}
                    </div>
                    <DishCard :dish="recipeCardDish(r)" :clickable="!isRecipeUnavailable(r)"
                        :show-actions="r.status === 'approved' && !isRecipeUnavailable(r)"
                        @click="openTutorial(r)" />
                </div>
            </div>

            <div v-else class="profile-empty">
                <el-empty :image-size="84" :description="emptyDesc">
                    <el-button type="primary" round @click="goUpload">上传我的食谱</el-button>
                </el-empty>
            </div>
        </template>

        <div v-else-if="activeDishes.length" class="dish-grid">
            <template v-if="tab === 'history'">
                <div v-for="item in historyItems" :key="item.dish.id || item.name" class="history-item">
                    <span class="history-time">{{ formatTime(item.time) }}</span>
                    <DishCard :dish="item.dish" clickable @click="openTutorial(item.dish)" />
                </div>
            </template>
            <template v-else>
                <DishCard v-for="d in activeDishes" :key="d.id || d.name" :dish="d" clickable
                    @click="openTutorial(d)" />
            </template>
        </div>

        <div v-else-if="!loading" class="profile-empty">
            <el-empty :image-size="84" :description="emptyDesc">
                <el-button type="primary" round tag="router-link" to="/home/all">去逛逛全部餐食</el-button>
            </el-empty>
        </div>

        <!-- 烹饪教学弹窗：从个人中心也能点开看做法 -->
        <DishTutorial v-model="tutorialVisible" :dish="activeDish" />

        <!-- ================= 更换头像弹窗 ================= -->
        <el-dialog v-model="avatarDialogVisible" title="更换头像" width="440px" append-to-body class="avatar-dialog">
            <div class="avatar-preview">
                <el-avatar v-if="isImageAvatar(draftAvatar)" :size="92" class="avatar-preview-img"
                    :src="draftAvatar" />
                <el-avatar v-else :size="92" class="avatar-preview-img">
                    <EmojiIcon :name="draftAvatar" :size="52" />
                </el-avatar>
            </div>

            <div class="avatar-section">
                <h4>选择预设头像</h4>
                <div class="emoji-grid">
                    <button v-for="emoji in avatarEmojis" :key="emoji" type="button" class="emoji-btn"
                        :class="{ 'is-on': draftAvatar === emoji }" :aria-label="`选择头像 ${emoji}`"
                        :aria-pressed="draftAvatar === emoji" @click="pickEmoji(emoji)">
                        <EmojiIcon :name="emoji" :size="30" />
                    </button>
                </div>
            </div>

            <div class="avatar-section">
                <h4>或者上传本地图片</h4>
                <div class="upload-row">
                    <el-button round :loading="uploadingAvatar" :disabled="uploadingAvatar"
                        @click="fileInput && fileInput.click()">选择图片</el-button>
                    <span class="upload-hint">支持 jpg / png / webp，自动压缩后上传</span>
                    <input ref="fileInput" class="file-hidden" type="file"
                        accept="image/jpeg,image/png,image/webp" @change="onFileChange" />
                </div>
            </div>

            <template #footer>
                <el-button round @click="avatarDialogVisible = false">取消</el-button>
                <el-button type="primary" round :loading="savingAvatar" :disabled="uploadingAvatar"
                    @click="saveAvatar">保存头像</el-button>
            </template>
        </el-dialog>

        <!-- ================= 修改用户名弹窗 ================= -->
        <el-dialog v-model="usernameDialogVisible" width="440px" append-to-body class="account-dialog"
            @closed="onUsernameDialogClosed">
            <template #header>
                <div class="account-dialog-head">
                    <h4>修改用户名</h4>
                    <p>2~16 位，支持中文、字母、数字和下划线</p>
                </div>
            </template>
            <el-form ref="usernameFormRef" class="account-form" :model="usernameForm" :rules="usernameRules"
                label-position="top" @submit.prevent>
                <el-form-item label="新用户名" prop="newUsername">
                    <el-input v-model.trim="usernameForm.newUsername" maxlength="16"
                        placeholder="例如：ai_foodie、爱吃的小王" autocomplete="username"
                        @keyup.enter="submitUsernameChange" />
                </el-form-item>
                <el-form-item label="当前密码" prop="currentPassword">
                    <el-input v-model.trim="usernameForm.currentPassword" type="password" show-password
                        placeholder="请输入当前密码，用于验证身份" autocomplete="current-password"
                        @keyup.enter="submitUsernameChange" />
                </el-form-item>
                <p class="account-tip">修改的是登录账号（username）；昵称、头像等不受影响，下次登录请使用新账号。</p>
            </el-form>
            <template #footer>
                <div class="account-dialog-footer">
                    <el-button round @click="usernameDialogVisible = false">取消</el-button>
                    <el-button type="primary" round :loading="submittingUsername" @click="submitUsernameChange">确认修改</el-button>
                </div>
            </template>
        </el-dialog>

        <!-- ================= 修改密码弹窗 ================= -->
        <el-dialog v-model="passwordDialogVisible" width="440px" append-to-body class="account-dialog"
            @closed="onPasswordDialogClosed">
            <template #header>
                <div class="account-dialog-head">
                    <h4>修改密码</h4>
                    <p>先输入原密码验证身份，新密码至少 6 位</p>
                </div>
            </template>
            <el-form ref="passwordFormRef" class="account-form" :model="passwordForm" :rules="passwordRules"
                label-position="top" @submit.prevent>
                <el-form-item label="原密码" prop="currentPassword">
                    <el-input v-model.trim="passwordForm.currentPassword" type="password" show-password
                        placeholder="请输入原密码，用于验证身份" autocomplete="current-password"
                        @keyup.enter="submitPasswordChange" />
                </el-form-item>
                <el-form-item label="新密码" prop="newPassword">
                    <el-input v-model.trim="passwordForm.newPassword" type="password" show-password
                        placeholder="至少 6 位，不能和原密码相同" autocomplete="new-password"
                        @keyup.enter="submitPasswordChange" />
                </el-form-item>
                <el-form-item label="确认新密码" prop="confirmPassword">
                    <el-input v-model.trim="passwordForm.confirmPassword" type="password" show-password
                        placeholder="请再次输入新密码" autocomplete="new-password"
                        @keyup.enter="submitPasswordChange" />
                </el-form-item>
                <p class="account-tip">修改成功后仍保持登录状态，下次登录请使用新密码。</p>
            </el-form>
            <template #footer>
                <div class="account-dialog-footer">
                    <el-button round @click="passwordDialogVisible = false">取消</el-button>
                    <el-button type="primary" round :loading="submittingPassword" @click="submitPasswordChange">确认修改</el-button>
                </div>
            </template>
        </el-dialog>
    </div>
</template>

<style scoped>
.profile-page {
    max-width: 1328px;
    margin: 0 auto;
    padding: 16px 24px 0;
}

.page-head {
    margin: 4px 4px 16px;
}

/* ---------- 个人资料卡 ---------- */
.profile-card {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 18px 28px;
    padding: 26px 30px;
    background: #FBF7F1;
    border-radius: 22px;
    box-shadow: 0 12px 30px rgba(120, 95, 70, .06);
}

.me {
    display: flex;
    align-items: center;
    gap: 18px;
    min-width: 0;
}

.me-avatar-wrap {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: center;
    gap: 9px;
}

.me-avatar {
    flex: none;
    background: #F3E4CB;
    border: 3px solid #fff;
    box-shadow: 0 6px 18px rgba(120, 95, 70, .12);
}

.avatar-edit {
    padding: 5px 13px;
    border: 0;
    border-radius: 999px;
    background: #F3E4CB;
    color: #5B4E42;
    font-family: inherit;
    font-size: 12.5px;
    line-height: 1.4;
    cursor: pointer;
    transition: background .15s ease, color .15s ease;
}

.avatar-edit:hover {
    background: #EEDDBE;
    color: #241F1A;
}

.avatar-edit:focus-visible {
    outline: 2px solid #2F5D3A;
    outline-offset: 2px;
}

.me-info {
    min-width: 0;
}

.me-name-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
}

.me-name {
    margin: 0;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: -0.2px;
    color: #241F1A;
}

.me-account-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    margin-top: 8px;
}

.me-sub {
    margin: 0;
    font-size: 13px;
    line-height: 28px;
    color: #8C847A;
}

.account-actions {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

.account-actions :deep(.el-button) {
    margin-left: 0;
    height: 28px;
    padding: 0 13px;
    border-color: #EADFD0;
    background: #FFFDF9;
    color: #6B5F52;
    font-size: 12.5px;
    font-weight: 500;
}

.account-actions :deep(.el-button:hover),
.account-actions :deep(.el-button:focus-visible) {
    border-color: #2F5D3A;
    background: #F3F8EC;
    color: #2F5D3A;
}

.account-dialog-head {
    padding-right: 26px;
}

.account-dialog-head h4 {
    margin: 0;
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -0.2px;
    color: #241F1A;
}

.account-dialog-head p {
    margin: 6px 0 0;
    font-size: 12.5px;
    line-height: 1.6;
    color: #8C847A;
}

.nick-edit {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

.nick-input {
    width: 230px;
}

/* 三个统计块 */
.me-stats {
    display: flex;
    gap: 12px;
}

.stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 84px;
    padding: 12px 12px 10px;
    border: 1px solid #EFE5D8;
    border-radius: 16px;
    background: #FFFDF9;
}

.stat b {
    font-size: 22px;
    line-height: 1.1;
    color: #2F5D3A;
}

.stat span {
    font-size: 12.5px;
    color: #8C847A;
}

/* ---------- 列表切换 ---------- */
.tabs-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
    margin: 18px 4px 14px;
}

.profile-segmented {
    --el-segmented-bg-color: transparent;
    --el-segmented-padding: 0;
    --el-segmented-color: #4A423A;
    --el-segmented-item-selected-bg-color: #F3E4CB;
    --el-segmented-item-selected-color: #241F1A;
    --el-segmented-item-hover-bg-color: #F5EBDC;
    --el-segmented-item-hover-color: #241F1A;
    font-size: 14.5px;
}

.profile-segmented :deep(.el-segmented__item) {
    padding: 8px 18px;
}

.profile-segmented :deep(.el-segmented__item-selected) {
    border-radius: 999px;
}

.profile-segmented :deep(.el-segmented__item.is-selected .el-segmented__item-label) {
    font-weight: 600;
}

/* ---------- 菜品网格：和首页 / 全部餐食保持 4 / 2 / 1 列 ---------- */
.dish-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 18px;
}

.history-item {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

.history-time {
    align-self: flex-start;
    padding: 3px 10px;
    border: 1px solid #EFE5D8;
    border-radius: 999px;
    background: #FBF7F1;
    font-size: 12px;
    color: #8C847A;
}

/* ---------- 我的食谱 ---------- */
.upload-entry {
    margin-left: 0;
    padding: 8px 18px;
}

.recipe-item {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

/* 菜品已被删除的食谱：弱化展示，禁用互动 */
.recipe-item.is-unavailable :deep(.dish) {
    filter: grayscale(.35);
}

.recipe-item.is-unavailable :deep(.dish-thumb),
.recipe-item.is-unavailable :deep(.dish-body) {
    opacity: .62;
}

.recipe-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 10px;
}

.recipe-meta {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 8px;
    min-width: 0;
}

.recipe-time {
    font-size: 12px;
    color: #8C847A;
}

.recipe-ops {
    display: inline-flex;
    gap: 2px;
    flex: none;
}

.recipe-reason {
    margin-top: -2px;
    padding: 7px 10px;
    border-radius: 10px;
    background: #FBE2DC;
    color: #A8452F;
    font-size: 12.5px;
    line-height: 1.6;
}

.recipe-op {
    padding: 4px 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    font-family: inherit;
    font-size: 12.5px;
    color: #6B5F52;
    cursor: pointer;
    transition: background .15s ease, color .15s ease;
}

.recipe-op:hover,
.recipe-op:focus-visible {
    background: #F3E4CB;
    color: #241F1A;
}

.recipe-op.is-danger:hover,
.recipe-op.is-danger:focus-visible {
    background: #FBE2DC;
    color: #A8452F;
}

.recipe-op:focus-visible {
    outline: none;
}

.profile-empty {
    margin-top: 4px;
    background: #FBF7F1;
    border-radius: 22px;
    box-shadow: 0 12px 30px rgba(120, 95, 70, .05);
}

@media (max-width: 1080px) {
    .dish-grid {
        grid-template-columns: repeat(2, 1fr);
    }
}

@media (max-width: 820px) {
    .profile-card {
        padding: 20px 16px;
        border-radius: 18px;
    }

    .me {
        gap: 12px;
    }

    .me-avatar {
        width: 64px !important;
        height: 64px !important;
        font-size: 30px;
    }

    .me-name {
        font-size: 19px;
    }

    .nick-input {
        width: 100%;
    }

    .nick-edit {
        width: 100%;
    }

    .me-stats {
        width: 100%;
    }

    .stat {
        flex: 1;
        min-width: 0;
        padding: 10px 6px 8px;
    }

    .dish-grid {
        grid-template-columns: 1fr 1fr;
        gap: 12px;
    }

    .profile-empty {
        border-radius: 18px;
    }
}

@media (max-width: 520px) {
    .dish-grid {
        grid-template-columns: 1fr;
    }

    .tabs-row {
        gap: 8px;
    }

    .profile-segmented {
        max-width: 100%;
        overflow-x: auto;
        font-size: 13px;
    }

    .profile-segmented :deep(.el-segmented__group) {
        width: max-content;
    }

    .profile-segmented :deep(.el-segmented__item) {
        padding: 8px 10px;
    }

    .tabs-row {
        overflow-x: auto;
        scrollbar-width: none;
    }

    .tabs-row::-webkit-scrollbar {
        display: none;
    }

    .profile-segmented {
        flex: 0 0 auto;
    }
}
</style>

<!-- 头像弹窗用 append-to-body 挂到 body 下，scoped 样式管不到，这里写全局类 -->
<style>
.avatar-dialog {
    max-width: 92vw;
    border-radius: 20px;
}

.avatar-dialog .el-dialog__body {
    padding-top: 6px;
}

.avatar-preview {
    display: flex;
    justify-content: center;
    margin-bottom: 16px;
}

.avatar-preview-img {
    background: #F3E4CB;
    border: 3px solid #fff;
    box-shadow: 0 8px 22px rgba(120, 95, 70, .14);
}

.avatar-section h4 {
    margin: 0 0 10px;
    font-size: 13.5px;
    font-weight: 700;
    color: #3B342C;
}

.avatar-section + .avatar-section {
    margin-top: 16px;
}

.emoji-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.emoji-btn {
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    padding: 0;
    border: 1.5px solid #EADFD0;
    border-radius: 14px;
    background: #FFFDF9;
    font-family: inherit;
    line-height: 1;
    cursor: pointer;
    transition: background .15s ease, border-color .15s ease;
}

.emoji-btn:hover {
    border-color: #D9B98C;
    background: #FFF8EF;
}

.emoji-btn.is-on {
    border-color: #2F5D3A;
    background: #E3EFD8;
    box-shadow: 0 0 0 2px rgba(47, 93, 58, .15);
}

.upload-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
}

.upload-hint {
    font-size: 12px;
    color: #A99C8C;
}

.file-hidden {
    display: none;
}

/* 修改用户名 / 修改密码弹窗（同样 append-to-body，用全局类） */
.account-dialog {
    max-width: 92vw;
    border-radius: 20px;
    overflow: hidden;
}

.account-dialog .el-dialog__header {
    padding: 22px 24px 0;
    margin-right: 0;
}

.account-dialog .el-dialog__headerbtn {
    top: 18px;
    right: 18px;
}

.account-dialog .el-dialog__body {
    padding: 16px 24px 4px;
}

.account-dialog .el-dialog__footer {
    padding: 0 24px 22px;
}

.account-dialog .account-form .el-form-item {
    margin-bottom: 24px;
}

.account-dialog .account-form .el-form-item__label {
    height: auto;
    margin-bottom: 6px;
    padding: 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    color: #6B5F52;
}

.account-dialog .account-form .el-input__wrapper {
    min-height: 44px;
    padding: 1px 14px;
    border-radius: 12px;
    background: #FFFDF9;
    box-shadow: 0 0 0 1px #EADFD0 inset;
    transition: box-shadow .15s ease, background .15s ease;
}

.account-dialog .account-form .el-input__wrapper:hover {
    box-shadow: 0 0 0 1px #D9B98C inset;
}

.account-dialog .account-form .el-input__wrapper.is-focus {
    background: #fff;
    box-shadow: 0 0 0 1px #2F5D3A inset, 0 0 0 4px rgba(47, 93, 58, .1);
}

.account-dialog .account-form .el-form-item.is-error .el-input__wrapper,
.account-dialog .account-form .el-form-item.is-error .el-input__wrapper.is-focus {
    box-shadow: 0 0 0 1px var(--el-color-danger) inset, 0 0 0 4px rgba(245, 108, 108, .1);
}

.account-dialog .account-form .el-input__inner {
    height: 42px;
    font-size: 14px;
    color: #241F1A;
}

.account-dialog .account-form .el-form-item__error {
    padding-top: 4px;
    font-size: 12px;
}

.account-dialog .account-dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}

.account-dialog .account-dialog-footer .el-button {
    min-width: 96px;
    height: 36px;
    margin-left: 0;
    font-size: 13.5px;
}

.account-dialog .account-dialog-footer .el-button--primary {
    font-weight: 600;
}

.account-tip {
    margin: 2px 0 0;
    padding: 10px 14px;
    border-radius: 12px;
    background: #FBF7F1;
    font-size: 12.5px;
    line-height: 1.7;
    color: #8C847A;
}
</style>
