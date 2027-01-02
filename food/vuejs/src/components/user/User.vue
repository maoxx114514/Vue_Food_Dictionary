<script setup>
// [文件说明] 个人中心：资料、头像、收藏点赞记录和我的食谱

import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage, ElMessageBox } from 'element-plus'
import DishCard from './subcomponents/DishCard.vue'
import DishTutorial from './subcomponents/DishTutorial.vue'
import { useUserStore } from '../stores/user.js'
import { useDishStore } from '../stores/dish.js'
import { useInteractionStore } from '../stores/interaction.js'
import { useRecipeStore, recipeStatusLabel } from '../stores/recipe.js'
import { DEFAULT_AVATAR, AVATAR_OPTIONS } from '../utils/index.js'

// 路由相关实例
const route = useRoute()
// 路由实例
const router = useRouter()
// 用户状态实例
const user = useUserStore()
// 菜品状态实例
const dishStore = useDishStore()
// 点赞收藏状态实例
const interaction = useInteractionStore()
// 我的食谱状态实例
const recipeStore = useRecipeStore()

const { recipes } = storeToRefs(recipeStore)
const { loading } = storeToRefs(dishStore)
const { likes, favorites, history } = storeToRefs(interaction)

// 个人中心当前标签
const tab = ref('likes')
// 烹饪教学弹窗开关
const tutorialVisible = ref(false)
// 当前查看的菜品
const activeDish = ref(null)

// 是否正在编辑昵称
const editing = ref(false)
// 昵称草稿
const nicknameDraft = ref('')

// 开始编辑昵称
function startEditNickname() {
    nicknameDraft.value = user.profile.nickname || ''
    editing.value = true
}

// 保存昵称
async function saveNickname() {
    const value = nicknameDraft.value.trim()
    if (!value || value.length > 12) {
        ElMessage.warning('昵称需要 1~12 个字')
        return
    }
    const result = await user.updateProfile({ nickname: value })
    if (!result.ok) {
        ElMessage.warning(result.message)
        return
    }
    editing.value = false
    ElMessage.success('昵称已更新')
}

// 头像弹窗开关
const avatarDialogVisible = ref(false)
// 待保存的头像地址
const draftAvatar = ref(DEFAULT_AVATAR)
// 头像保存中状态
const savingAvatar = ref(false)

// 打开更换头像弹窗
function openAvatarDialog() {
    draftAvatar.value = user.profile.avatar || DEFAULT_AVATAR
    avatarDialogVisible.value = true
}

// 保存所选头像
async function saveAvatar() {
    if (savingAvatar.value) return
    savingAvatar.value = true
    const result = await user.updateProfile({ avatar: draftAvatar.value })
    savingAvatar.value = false
    if (!result.ok) {
        ElMessage.warning(result.message)
        return
    }
    avatarDialogVisible.value = false
    ElMessage.success('头像已更新')
}

// 修改用户名弹窗开关
const usernameDialogVisible = ref(false)
// 修改用户名表单
const usernameForm = reactive({ newUsername: '', currentPassword: '' })

// 提交修改用户名
async function submitUsername() {
    const result = await user.renameUsername(usernameForm.newUsername.trim(), usernameForm.currentPassword.trim())
    if (!result.ok) {
        ElMessage.warning(result.message)
        return
    }
    usernameDialogVisible.value = false
    usernameForm.newUsername = ''
    usernameForm.currentPassword = ''
    ElMessage.success('用户名已修改')
}

// 修改密码弹窗开关
const passwordDialogVisible = ref(false)
// 修改密码表单
const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })

// 提交修改密码
async function submitPassword() {
    if (passwordForm.newPassword.length < 6) {
        ElMessage.warning('新密码至少 6 位')
        return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        ElMessage.warning('两次输入的新密码不一致')
        return
    }
    const result = await user.changePassword(
        passwordForm.currentPassword.trim(),
        passwordForm.newPassword.trim(),
        passwordForm.confirmPassword.trim()
    )
    if (!result.ok) {
        ElMessage.warning(result.message)
        return
    }
    passwordDialogVisible.value = false
    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    ElMessage.success('密码已修改')
}

// 我点赞过的菜品
const likedDishes = computed(() => likes.value.filter(Boolean))
// 我收藏的菜品
const favoriteDishes = computed(() => favorites.value.filter(Boolean))
// 我的浏览记录
const historyItems = computed(() => history.value.filter((item) => item.dish))
// 我上传的食谱
const myRecipes = computed(() =>
    [...recipes.value].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
)

// 个人中心标签配置
const tabOptions = computed(() => [
    { label: `点赞 ${likedDishes.value.length}`, value: 'likes' },
    { label: `收藏 ${favoriteDishes.value.length}`, value: 'favorites' },
    { label: `浏览记录 ${historyItems.value.length}`, value: 'history' },
    { label: `我的食谱 ${myRecipes.value.length}`, value: 'recipes' }
])

// 当前标签下展示的菜品
const activeDishes = computed(() => {
    if (tab.value === 'likes') return likedDishes.value
    if (tab.value === 'favorites') return favoriteDishes.value
    if (tab.value === 'recipes') return myRecipes.value
    return historyItems.value.map((item) => item.dish)
})

// 当前标签没有数据时的提示
const emptyDesc = computed(() => {
    if (tab.value === 'likes') return '还没有点赞过的菜品'
    if (tab.value === 'favorites') return '收藏夹还是空的'
    if (tab.value === 'recipes') return '还没有上传过食谱'
    return '还没有浏览记录'
})

// 监听状态变化并刷新数据
watch(
    () => route.query.tab,
    (value) => {
        if (['likes', 'favorites', 'history', 'recipes'].includes(value)) tab.value = value
    },
    { immediate: true }
)

// 打开烹饪教学弹窗
function openTutorial(dish) {
    activeDish.value = dish
    tutorialVisible.value = true
}

// 把食谱转换为菜品卡片数据
function recipeCard(recipe) {
    return recipe.status === 'approved' && recipe.approvedDishId
        ? { ...recipe, id: recipe.approvedDishId }
        : recipe
}

// 判断食谱对应菜品是否已删除或下架
function recipeUnavailable(recipe) {
    return recipe.status === 'approved' && !recipe.approvedDishId
}

// 删除食谱
async function removeRecipe(recipe) {
    try {
        await ElMessageBox.confirm(`确定删除食谱「${recipe.name}」吗？`, '提示', { type: 'warning' })
        await recipeStore.removeRecipe(recipe.id)
        ElMessage.success('食谱已删除')
    } catch (err) {
        if (err !== 'cancel') ElMessage.warning(err.message || '删除失败')
    }
}

// 清空我的浏览记录
async function clearHistory() {
    try {
        await ElMessageBox.confirm('确定清空全部浏览记录吗？', '提示', { type: 'warning' })
    } catch {
        return
    }
    const result = await interaction.clearHistory()
    if (result.ok) ElMessage.success('浏览记录已清空')
    else ElMessage.warning(result.message || '清空失败')
}

// 格式化时间显示
function formatTime(ts) {
    const date = new Date(ts)
    if (Number.isNaN(date.getTime())) return ''
    return `${date.getMonth() + 1}-${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 页面初始化时加载数据
onMounted(() => {
    dishStore.fetchDishes(true)
    recipeStore.load(true)
    interaction.loadForUser(true)
})
</script>

<template>
    <div class="profile-page" v-loading="loading">
        <h2 class="page-title">个人中心</h2>

        <section class="profile-card">
            <div class="me">
                <div class="me-avatar-wrap">
                    <el-avatar :size="76" :src="user.profile.avatar || DEFAULT_AVATAR" />
                    <el-button size="small" @click="openAvatarDialog">更换头像</el-button>
                </div>

                <div class="me-info">
                    <div class="me-name-row">
                        <template v-if="!editing">
                            <h3>{{ user.profile.nickname || user.profile.username }}</h3>
                            <el-button link type="primary" @click="startEditNickname">编辑昵称</el-button>
                        </template>
                        <template v-else>
                            <el-input v-model="nicknameDraft" size="small" maxlength="12" style="width: 160px" />
                            <el-button size="small" type="primary" @click="saveNickname">保存</el-button>
                            <el-button size="small" @click="editing = false">取消</el-button>
                        </template>
                    </div>
                    <p class="me-sub">账号：{{ user.profile.username }}</p>
                    <div class="account-actions">
                        <el-button size="small" @click="usernameDialogVisible = true">修改用户名</el-button>
                        <el-button size="small" @click="passwordDialogVisible = true">修改密码</el-button>
                    </div>
                </div>
            </div>

            <div class="me-stats">
                <div class="stat"><b>{{ likedDishes.length }}</b><span>点赞</span></div>
                <div class="stat"><b>{{ favoriteDishes.length }}</b><span>收藏</span></div>
                <div class="stat"><b>{{ historyItems.length }}</b><span>浏览记录</span></div>
            </div>
        </section>

        <div class="tabs-row">
            <el-segmented v-model="tab" :options="tabOptions" />
            <el-button v-if="tab === 'history' && historyItems.length" link type="primary" @click="clearHistory">
                清空浏览记录
            </el-button>
            <el-button v-if="tab === 'recipes'" type="primary" round @click="router.push('/home/upload')">
                上传新食谱
            </el-button>
        </div>

        <div v-if="tab === 'recipes' && myRecipes.length" class="dish-grid">
            <div v-for="r in myRecipes" :key="r.id" class="recipe-item">
                <div class="recipe-top">
                    <div class="recipe-meta">
                        <el-tag :type="r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'warning'" size="small">
                            {{ recipeStatusLabel(r.status) }}
                        </el-tag>
                        <span class="recipe-time">{{ formatTime(r.createdAt) }} 提交</span>
                    </div>
                    <div class="recipe-ops">
                        <el-button link type="primary" size="small" @click="router.push({ path: '/home/upload', query: { edit: r.id } })">
                            编辑
                        </el-button>
                        <el-button link type="danger" size="small" @click="removeRecipe(r)">删除</el-button>
                    </div>
                </div>
                <div v-if="r.status === 'rejected' && r.rejectReason" class="recipe-reason">
                    驳回原因：{{ r.rejectReason }}
                </div>
                <DishCard :dish="recipeCard(r)" :clickable="!recipeUnavailable(r)"
                    :show-actions="r.status === 'approved' && !recipeUnavailable(r)" @click="openTutorial(r)" />
            </div>
        </div>

        <div v-else-if="tab !== 'recipes' && activeDishes.length" class="dish-grid">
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

        <el-empty v-else-if="!loading" :description="emptyDesc">
            <el-button v-if="tab === 'recipes'" type="primary" round @click="router.push('/home/upload')">上传我的食谱</el-button>
            <el-button v-else type="primary" round @click="router.push('/home/all')">去逛逛全部餐食</el-button>
        </el-empty>

        <DishTutorial v-model="tutorialVisible" :dish="activeDish" />

        <el-dialog v-model="avatarDialogVisible" title="更换头像" width="420px">
            <div class="avatar-preview">
                <el-avatar :size="88" :src="draftAvatar" />
            </div>
            <p class="dialog-label">选择预设头像</p>
            <div class="emoji-grid">
                <button v-for="(icon, i) in AVATAR_OPTIONS" :key="icon" type="button" class="emoji-btn"
                    :class="{ 'is-on': draftAvatar === icon }" @click="draftAvatar = icon">
                    <img :src="icon" :alt="'头像 ' + (i + 1)" style="width:30px;height:30px" />
                </button>
            </div>
            <template #footer>
                <el-button @click="avatarDialogVisible = false">取消</el-button>
                <el-button type="primary" :loading="savingAvatar" @click="saveAvatar">保存头像</el-button>
            </template>
        </el-dialog>

        <el-dialog v-model="usernameDialogVisible" title="修改用户名" width="420px">
            <el-form label-position="top">
                <el-form-item label="新用户名">
                    <el-input v-model="usernameForm.newUsername" maxlength="16" placeholder="2~16 位，中文/字母/数字/下划线" />
                </el-form-item>
                <el-form-item label="当前密码">
                    <el-input v-model="usernameForm.currentPassword" type="password" show-password placeholder="请输入当前密码" />
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="usernameDialogVisible = false">取消</el-button>
                <el-button type="primary" @click="submitUsername">确认修改</el-button>
            </template>
        </el-dialog>

        <el-dialog v-model="passwordDialogVisible" title="修改密码" width="420px">
            <el-form label-position="top">
                <el-form-item label="原密码">
                    <el-input v-model="passwordForm.currentPassword" type="password" show-password />
                </el-form-item>
                <el-form-item label="新密码">
                    <el-input v-model="passwordForm.newPassword" type="password" show-password placeholder="至少 6 位" />
                </el-form-item>
                <el-form-item label="确认新密码">
                    <el-input v-model="passwordForm.confirmPassword" type="password" show-password />
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="passwordDialogVisible = false">取消</el-button>
                <el-button type="primary" @click="submitPassword">确认修改</el-button>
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

.page-title {
    margin: 0 4px 16px;
    font-size: 26px;
}

.profile-card {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 24px;
    background: #FBF7F1;
    border-radius: 16px;
}

.me {
    display: flex;
    align-items: center;
    gap: 18px;
}

.me-avatar-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
}

.me-avatar {
    background: #F3E4CB;
}

.me-name-row {
    display: flex;
    align-items: center;
    gap: 10px;
}

.me-name-row h3 {
    margin: 0;
    font-size: 22px;
}

.me-sub {
    margin: 6px 0;
    font-size: 13px;
    color: #8C847A;
}

.account-actions {
    display: flex;
    gap: 8px;
}

.me-stats {
    display: flex;
    gap: 12px;
}

.stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 82px;
    padding: 10px;
    background: #fff;
    border-radius: 12px;
}

.stat b {
    font-size: 22px;
    color: #2F5D3A;
}

.stat span {
    font-size: 12px;
    color: #8C847A;
}

.tabs-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin: 18px 4px 14px;
}

.dish-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 18px;
}

.recipe-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}

.recipe-meta,
.recipe-ops {
    display: flex;
    align-items: center;
    gap: 8px;
}

.recipe-time {
    font-size: 12px;
    color: #8C847A;
}

.recipe-reason {
    margin-bottom: 8px;
    font-size: 12px;
    color: #C45656;
}

.history-item {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.history-time {
    align-self: flex-start;
    font-size: 12px;
    color: #8C847A;
}

.avatar-preview {
    text-align: center;
    margin-bottom: 16px;
}

.dialog-label {
    margin: 12px 0 8px;
    font-size: 13px;
    color: #6B5F52;
}

.emoji-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.emoji-btn {
    width: 42px;
    height: 42px;
    border: 1px solid #EADFD0;
    border-radius: 10px;
    background: #fff;
    cursor: pointer;
}

.emoji-btn.is-on {
    border-color: #2F5D3A;
    background: #F3F8EC;
}

@media (max-width: 1100px) {
    .dish-grid {
        grid-template-columns: repeat(3, 1fr);
    }
}

@media (max-width: 820px) {
    .dish-grid {
        grid-template-columns: repeat(2, 1fr);
    }
}

@media (max-width: 520px) {
    .profile-page {
        padding: 12px 14px 0;
    }

    .dish-grid {
        grid-template-columns: 1fr;
    }
}
</style>
