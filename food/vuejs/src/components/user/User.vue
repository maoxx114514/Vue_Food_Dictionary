<!-- [文件说明] 个人中心：资料、头像、收藏点赞记录和我的食谱 -->

<template>
    <div class="profile-page" v-loading="loading">
        <header class="page-head">
            <span class="page-kicker">FOOD ARCHIVE / PROFILE</span>
            <h2 class="page-title">个人中心</h2>
        </header>

        <section class="profile-card">
            <!-- 顶部胶带标签 -->
            <span class="profile-tape" aria-hidden="true">MEMBER FILE</span>

            <!-- 左边：蓝白档案证，放头像和身份信息 -->
            <div class="me">
                <div class="me-avatar-wrap">
                    <div class="avatar-frame">
                        <el-avatar :size="92" :src="user.profile.avatar || DEFAULT_AVATAR" />
                    </div>
                    <el-button class="avatar-btn" size="small" @click="openAvatarDialog">更换头像</el-button>
                </div>

                <div class="me-info">
                    <span class="me-kicker">
                        <span class="me-kicker-en">ACCOUNT FILE</span>
                        <span class="me-kicker-cn">/ 个人档案</span>
                    </span>
                    <div class="me-name-row">
                        <template v-if="!editing">
                            <h3>{{ user.profile.nickname || user.profile.username }}</h3>
                            <button type="button" class="name-edit-btn" @click="startEditNickname">编辑昵称</button>
                        </template>
                        <template v-else>
                            <el-input v-model="nicknameDraft" size="small" maxlength="12" class="nickname-input" />
                            <el-button size="small" type="primary" @click="saveNickname">保存</el-button>
                            <el-button size="small" @click="editing = false">取消</el-button>
                        </template>
                    </div>
                    <p class="me-sub">
                        <span class="me-sub-label">账号</span>
                        <span class="me-sub-value">{{ user.profile.username }}</span>
                    </p>
                </div>

                <span class="me-file-no">NO. {{ memberNumber }}</span>
            </div>

            <!-- 右边：上面是活动记录，下面是账号设置 -->
            <div class="profile-side">
                <div class="side-block">
                    <div class="side-head">
                        <span>ACTIVITY LOG</span>
                        <small>我的记录</small>
                    </div>
                    <div class="me-stats">
                        <div class="stat">
                            <span class="stat-no">01</span>
                            <b>{{ likedDishes.length }}</b>
                            <span class="stat-label">点赞</span>
                        </div>
                        <div class="stat">
                            <span class="stat-no">02</span>
                            <b>{{ favoriteDishes.length }}</b>
                            <span class="stat-label">收藏</span>
                        </div>
                        <div class="stat">
                            <span class="stat-no">03</span>
                            <b>{{ historyItems.length }}</b>
                            <span class="stat-label">浏览记录</span>
                        </div>
                    </div>
                </div>

                <div class="side-block">
                    <div class="side-head">
                        <span>ACCOUNT SETTINGS</span>
                        <small>账号设置</small>
                    </div>
                    <div class="account-actions">
                        <el-button class="account-btn" @click="usernameDialogVisible = true">修改用户名</el-button>
                        <el-button class="account-btn" @click="passwordDialogVisible = true">修改密码</el-button>
                    </div>
                </div>
            </div>
        </section>

        <div class="tabs-row">
            <div class="menu-title">
                <span class="menu-title-en">ARCHIVE INDEX</span>
                <span class="menu-title-cn">档案目录</span>
            </div>

            <div class="menu-tabs" role="group" aria-label="个人中心分类">
                <button v-for="item in tabOptions" :key="item.value" type="button" class="menu-tab"
                    :class="{ active: tab === item.value }" :aria-pressed="tab === item.value"
                    @click="tab = item.value">
                    <span>{{ item.label }}</span>
                    <b class="menu-count">{{ item.count }}</b>
                </button>
            </div>

            <div v-if="(tab === 'history' && historyItems.length) || tab === 'recipes'" class="menu-actions">
                <el-button v-if="tab === 'history' && historyItems.length" class="menu-clear" link type="primary"
                    @click="clearHistory">
                    清空浏览记录
                </el-button>
                <el-button v-if="tab === 'recipes'" class="menu-upload" type="primary" round
                    @click="router.push('/home/upload')">
                    上传新食谱
                </el-button>
            </div>
        </div>

        <div v-if="tab === 'recipes' && myRecipes.length" class="dish-grid">
            <div v-for="r in myRecipes" :key="r.id" class="recipe-item">
                <span class="recipe-tape" :class="'is-' + r.status">{{ statusText(r.status) }}</span>
                <Card :dish="recipeCard(r)" :clickable="!recipeUnavailable(r)"
                    :show-actions="r.status === 'approved' && !recipeUnavailable(r)"
                    :hint="r.status === 'approved' ? '点击查看烹饪教学 →' : '点击预览食谱 →'"
                    @click="openTutorial(r)">
                    <template v-if="r.status !== 'approved'" #actions>
                        <button type="button" class="recipe-op"
                            @click.stop="router.push({ path: '/home/upload', query: { edit: r.id } })">
                            编辑
                        </button>
                        <button type="button" class="recipe-op is-danger"
                            @click.stop="removeRecipe(r)">删除</button>
                    </template>
                </Card>
            </div>
        </div>

        <div v-else-if="tab !== 'recipes' && activeDishes.length" class="dish-grid">
            <template v-if="tab === 'history'">
                <div v-for="item in historyItems" :key="item.dish.id || item.name" class="history-item">
                    <span class="history-time">浏览于 {{ formatTime(item.time) }}</span>
                    <Card :dish="item.dish" clickable @click="openTutorial(item.dish)" />
                </div>
            </template>
            <template v-else>
                <Card v-for="d in activeDishes" :key="d.id || d.name" :dish="d" clickable
                    @click="openTutorial(d)" />
            </template>
        </div>

        <el-empty v-else-if="!loading" :description="emptyDesc">
            <el-button v-if="tab === 'recipes'" type="primary" round @click="router.push('/home/upload')">上传我的食谱</el-button>
            <el-button v-else type="primary" round @click="router.push('/home/all')">去逛逛全部餐食</el-button>
        </el-empty>

        <Popup v-model="tutorialVisible" :dish="activeDish" />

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

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage, ElMessageBox } from 'element-plus'
import Card from '../common/Card.vue'
import Popup from '../common/Popup.vue'
import { useUserStore } from '../../store/user.js'
import { useDishStore } from '../../store/dish.js'
import { useActionStore } from '../../store/action.js'
import { useRecipeStore, statusText } from '../../store/recipe.js'
import { DEFAULT_AVATAR, AVATAR_OPTIONS } from '../../utils/config.js'

// 路由相关实例
const route = useRoute()
// 路由实例
const router = useRouter()
// 用户状态实例
const user = useUserStore()
// 菜品状态实例
const dishStore = useDishStore()
// 点赞收藏状态实例
const action = useActionStore()
// 我的食谱状态实例
const recipeStore = useRecipeStore()

const { recipes } = storeToRefs(recipeStore)
const { loading } = storeToRefs(dishStore)
const { likes, favorites, history } = storeToRefs(action)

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
    const result = await user.changeUsername(usernameForm.newUsername.trim(), usernameForm.currentPassword.trim())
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
// 用户编号补成三位，作为档案卡右上角的编号
const memberNumber = computed(() => {
    const id = user.profile.id
    if (!id) return '—'
    return String(id).padStart(3, '0')
})
// 我上传的食谱
const myRecipes = computed(() =>
    [...recipes.value].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
)

// 个人中心标签配置
const tabOptions = computed(() => [
    { label: '点赞', count: likedDishes.value.length, value: 'likes' },
    { label: '收藏', count: favoriteDishes.value.length, value: 'favorites' },
    { label: '浏览记录', count: historyItems.value.length, value: 'history' },
    { label: '我的食谱', count: myRecipes.value.length, value: 'recipes' }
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
        await recipeStore.remove(recipe.id)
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
    const result = await action.clearHistory()
    if (result.ok) ElMessage.success('浏览记录已清空')
    else ElMessage.warning(result.message || '清空失败')
}

// 格式化时间显示
function formatTime(ts) {
    const date = new Date(ts)
    if (Number.isNaN(date.getTime())) return ''
    const pad = (value) => String(value).padStart(2, '0')
    const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
    const daysAgo = Math.round((todayStart - dayStart) / 86400000)

    if (daysAgo === 0) return `今天 ${clock}`
    if (daysAgo === 1) return `昨天 ${clock}`
    if (date.getFullYear() === now.getFullYear()) {
        return `${date.getMonth() + 1}月${date.getDate()}日 ${clock}`
    }
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${clock}`
}

// 页面初始化时加载数据
onMounted(() => {
    dishStore.load(true)
    recipeStore.load(true)
    action.load(true)
})
</script>

<style scoped>
.profile-page {
    max-width: 1328px;
    margin: 0 auto;
    padding: 16px 24px 0;
}

.page-head {
    margin: 2px 0 16px;
}

.page-title {
    margin: 0;
    font-size: 29px;
}

.profile-card {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1.06fr) minmax(360px, .94fr);
    align-items: stretch;
    padding: 12px;
    border: 1px solid rgba(22, 54, 95, .16);
    border-radius: 18px;
    background-color: var(--arc-paper);
    background-image:
        radial-gradient(rgba(22, 54, 95, .04) 1px, transparent 1px),
        linear-gradient(180deg, rgba(255, 255, 255, .7), rgba(255, 255, 255, .1));
    background-size: 14px 14px, 100% 100%;
    box-shadow: 7px 8px 0 var(--arc-shadow), 0 20px 36px rgba(30, 98, 164, .12);
}

.profile-tape {
    position: absolute;
    top: -14px;
    left: 34px;
    z-index: 4;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 28px;
    padding: 0 18px;
    border: 1px solid rgba(22, 54, 95, .1);
    background: repeating-linear-gradient(135deg, #98E9FF 0 8px, #B9F2FF 8px 16px);
    color: #174E90;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.4px;
    line-height: 1;
    transform: rotate(-2deg);
    box-shadow: 0 3px 8px rgba(22, 54, 95, .12);
    pointer-events: none;
}

.me {
    position: relative;
    display: flex;
    align-items: center;
    gap: 22px;
    min-width: 0;
    padding: 28px 30px 26px;
    overflow: hidden;
    border-radius: 14px;
    color: #fff;
    background:
        radial-gradient(circle at 1px 1px, rgba(255, 255, 255, .30) 1px, transparent 1.6px) 0 0 / 16px 16px,
        repeating-linear-gradient(135deg, rgba(255, 255, 255, .14) 0 9px, transparent 9px 28px),
        linear-gradient(135deg, #1D5FD0 0%, #2F7FFF 48%, #5CDDFF 100%);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .35), 5px 5px 0 rgba(22, 54, 95, .16);
}

.me::before {
    content: '';
    position: absolute;
    top: -70px;
    right: 16%;
    width: 170px;
    height: 280px;
    background: rgba(255, 255, 255, .08);
    transform: rotate(24deg);
    pointer-events: none;
}

.me::after {
    content: '';
    position: absolute;
    right: 22px;
    bottom: 18px;
    width: 84px;
    height: 10px;
    border-top: 2px solid rgba(255, 255, 255, .34);
    border-bottom: 2px solid rgba(255, 255, 255, .34);
    transform: skewX(-24deg);
    opacity: .8;
    pointer-events: none;
}

.me > * {
    position: relative;
    z-index: 1;
}

.me-avatar-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex: none;
    gap: 12px;
}

.avatar-frame {
    position: relative;
    width: 92px;
    height: 92px;
}

.avatar-frame::before {
    content: '';
    position: absolute;
    inset: -10px;
    border: 4px solid rgba(255, 224, 102, .92);
    border-right-color: rgba(255, 255, 255, .8);
    border-bottom-color: transparent;
    border-radius: 50%;
    transform: rotate(-22deg);
    pointer-events: none;
}

.avatar-frame :deep(.el-avatar) {
    display: block;
    border: 4px solid rgba(255, 255, 255, .92);
    background: #E3F6FF;
    box-shadow: 5px 5px 0 rgba(13, 58, 122, .22);
}

.avatar-btn {
    width: 92px;
    height: 30px;
    margin: 0;
    padding: 0;
    border-color: rgba(255, 255, 255, .6);
    border-radius: 999px;
    background: rgba(255, 255, 255, .92);
    color: var(--arc-blue-deep);
    font-size: 12px;
    font-weight: 700;
    box-shadow: 2px 2px 0 rgba(11, 49, 100, .2);
}

.avatar-btn:hover {
    border-color: #fff;
    background: #fff;
    color: var(--arc-blue-deep);
}

.me-info {
    flex: 1;
    min-width: 0;
}

.me-kicker {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 3px 7px;
    width: 100%;
    margin-bottom: 9px;
    color: rgba(255, 255, 255, .82);
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.4px;
    line-height: 1.2;
}

.me-kicker::before {
    content: '';
    width: 16px;
    height: 3px;
    border-radius: 2px;
    background: var(--arc-yellow);
    box-shadow: 2px 2px 0 rgba(13, 58, 122, .22);
}

.me-kicker-en,
.me-kicker-cn {
    white-space: nowrap;
}

.me-name-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-height: 34px;
}

.me-name-row h3 {
    margin: 0;
    max-width: 100%;
    color: #fff;
    font-size: 28px;
    font-weight: 900;
    letter-spacing: .2px;
    line-height: 1.15;
    text-shadow: 2px 2px 0 rgba(11, 49, 100, .22);
    overflow-wrap: anywhere;
}

.name-edit-btn {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 10px;
    border: 1px solid rgba(255, 255, 255, .55);
    border-radius: 999px;
    background: rgba(255, 255, 255, .14);
    color: #fff;
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    transition: background .15s ease, color .15s ease, border-color .15s ease;
}

.name-edit-btn:hover {
    border-color: #fff;
    background: #fff;
    color: var(--arc-blue-deep);
}

.name-edit-btn:focus-visible {
    outline: 2px solid var(--arc-yellow);
    outline-offset: 2px;
}

.nickname-input {
    width: 170px;
    max-width: 100%;
}

.me-sub {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 10px 0 0;
    font-size: 13px;
    color: rgba(255, 255, 255, .88);
}

.me-sub-label {
    padding: 3px 8px;
    border-radius: 999px;
    background: rgba(9, 43, 95, .22);
    color: rgba(255, 255, 255, .82);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: .8px;
}

.me-sub-value {
    font-weight: 700;
    letter-spacing: .3px;
    overflow-wrap: anywhere;
}

.me-file-no {
    position: absolute;
    top: 18px;
    right: 20px;
    z-index: 2;
    padding: 4px 8px;
    border: 1px solid rgba(255, 255, 255, .38);
    border-radius: 4px;
    background: rgba(11, 55, 114, .16);
    color: rgba(255, 255, 255, .86);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1px;
    line-height: 1.2;
}

.profile-side {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 18px;
    min-width: 0;
    padding: 14px 14px 14px 28px;
}

.side-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 9px;
    color: var(--arc-blue-deep);
    line-height: 1.2;
}

.side-head::before {
    content: '';
    flex: none;
    width: 3px;
    height: 13px;
    border-radius: 2px;
    background: var(--arc-blue);
    box-shadow: 2px 2px 0 var(--arc-yellow);
}

.side-head span {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.2px;
}

.side-head small {
    margin-left: auto;
    color: var(--arc-muted);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: .4px;
}

.account-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.account-actions :deep(.el-button + .el-button) {
    margin-left: 0;
}

.account-btn {
    flex: 1;
    height: 36px;
    margin: 0;
    padding: 0 12px;
    border-color: var(--arc-line-strong);
    border-radius: 10px;
    background: linear-gradient(180deg, #fff, #F3FBFF);
    color: var(--arc-blue-deep);
    font-size: 13px;
    font-weight: 700;
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .10);
}

.account-btn:hover {
    border-color: var(--arc-blue);
    background: #EAF8FF;
    color: var(--arc-blue-deep);
}

.me-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    width: 100%;
}

.stat {
    --stat-accent: var(--arc-blue);
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
    padding: 9px 10px 10px 12px;
    overflow: hidden;
    border: 1px solid var(--arc-line);
    border-left: 3px solid var(--stat-accent);
    border-radius: 10px;
    background: linear-gradient(180deg, #fff, #F2FBFF);
    box-shadow: 2px 3px 0 rgba(25, 83, 145, .10);
    transition: transform .18s ease, box-shadow .18s ease;
}

.stat:nth-child(2) {
    --stat-accent: #18A8C9;
}

.stat:nth-child(3) {
    --stat-accent: #D99A1E;
}

.stat::after {
    content: '';
    position: absolute;
    top: -16px;
    right: -12px;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    background: rgba(68, 217, 255, .16);
    pointer-events: none;
}

.stat:hover {
    transform: translateY(-2px);
    box-shadow: 3px 5px 0 rgba(25, 83, 145, .12);
}

.stat b {
    position: relative;
    z-index: 1;
    margin-top: 5px;
    font-size: 27px;
    font-weight: 900;
    line-height: 1;
    color: var(--stat-accent);
}

.stat-no {
    position: absolute;
    top: 6px;
    right: 8px;
    z-index: 1;
    color: #8FB3D5;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1px;
}

.stat-label {
    font-size: 12px;
    color: var(--arc-muted);
}

.tabs-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin: 18px 4px 14px;
}

.menu-title {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 1px;
    padding-left: 10px;
    border-left: 4px solid var(--arc-blue);
    line-height: 1.15;
}

.menu-title-en {
    color: var(--arc-blue);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.35px;
}

.menu-title-cn {
    color: var(--arc-ink);
    font-size: 14px;
    font-weight: 800;
    letter-spacing: .4px;
}

.menu-tabs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    padding: 4px;
    border: 1px solid var(--arc-line);
    border-radius: 12px;
    background: rgba(227, 246, 255, .9);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 3px 3px 0 rgba(25, 83, 145, .08);
}

.menu-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 13px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--arc-text-regular);
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
    transition: background .18s ease, color .18s ease, box-shadow .18s ease;
}

.menu-tab:hover {
    background: rgba(255, 255, 255, .72);
    color: var(--arc-blue-deep);
}

.menu-tab.active {
    background: linear-gradient(135deg, var(--arc-sky), var(--arc-blue));
    color: #fff;
    box-shadow: 2px 2px 0 rgba(17, 59, 112, .2);
}

.menu-tab.active:hover {
    color: #fff;
}

.menu-tab:focus-visible {
    outline: 2px solid var(--arc-blue);
    outline-offset: 2px;
}

.menu-count {
    display: grid;
    place-items: center;
    min-width: 20px;
    height: 20px;
    padding: 0 5px;
    border-radius: 999px;
    background: rgba(47, 127, 255, .12);
    color: var(--arc-blue-deep);
    font-size: 11px;
    font-weight: 800;
    line-height: 1;
}

.menu-tab.active .menu-count {
    background: var(--arc-yellow);
    color: var(--arc-ink);
    box-shadow: 1px 1px 0 rgba(17, 59, 112, .16);
}

.menu-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-left: auto;
}

.menu-clear {
    padding: 6px 12px;
    border: 1px solid var(--arc-line-strong);
    border-radius: 999px;
    background: rgba(255, 255, 255, .82);
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .08);
    font-weight: 700;
}

.dish-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 18px;
}

.recipe-item {
    position: relative;
    min-width: 0;
    padding-top: 10px;
}

.recipe-tape {
    position: absolute;
    top: 0;
    left: 50%;
    z-index: 5;
    display: inline-flex;
    align-items: center;
    padding: 4px 14px;
    border: 1px solid rgba(255, 255, 255, .55);
    border-radius: 2px;
    box-shadow: 0 2px 5px rgba(22, 54, 95, .14);
    font-size: 11px;
    font-weight: 800;
    letter-spacing: .2px;
    line-height: 1.3;
    white-space: nowrap;
    backdrop-filter: blur(2.5px);
    -webkit-backdrop-filter: blur(2.5px);
    transform: translateX(-50%) rotate(-2deg);
    transition: transform .2s ease;
    pointer-events: none;
}

.recipe-item:hover .recipe-tape {
    transform: translate(-50%, -3px) rotate(-2deg);
}

.recipe-tape.is-pending {
    background: linear-gradient(135deg, rgba(255, 224, 130, .88), rgba(255, 238, 174, .74));
    color: #7A5A00;
    box-shadow: 0 2px 5px rgba(122, 90, 0, .16);
}

.recipe-tape.is-approved {
    background: linear-gradient(135deg, rgba(126, 240, 190, .86), rgba(182, 248, 218, .72));
    color: #145C43;
    box-shadow: 0 2px 5px rgba(20, 92, 67, .16);
}

.recipe-tape.is-rejected {
    background: linear-gradient(135deg, rgba(255, 160, 150, .88), rgba(255, 198, 190, .74));
    color: #8E2F27;
    box-shadow: 0 2px 5px rgba(142, 47, 39, .16);
}

.recipe-op {
    display: inline-flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    height: 34px;
    padding: 0 6px;
    border: 1px solid var(--arc-line);
    border-radius: 8px;
    background: var(--arc-paper);
    color: #2D5D90;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1;
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .06);
    cursor: pointer;
    transition: background .15s ease, border-color .15s ease, color .15s ease,
        box-shadow .15s ease, transform .15s ease;
}

.recipe-op:hover {
    border-color: #69B9FF;
    background: #EEF9FF;
    color: var(--arc-ink);
}

.recipe-op:focus-visible {
    outline: 2px solid var(--arc-blue);
    outline-offset: 1px;
}

.recipe-op.is-danger {
    color: #B4483E;
}

.recipe-op.is-danger:hover {
    border-color: #F0B5AE;
    background: #FFF2F0;
    color: #9C3A31;
}

.history-item {
    position: relative;
    display: flex;
    flex-direction: column;
    padding-top: 10px;
}

.history-time {
    position: absolute;
    top: 0;
    left: 50%;
    z-index: 5;
    display: inline-flex;
    align-items: center;
    padding: 4px 14px;
    border: 1px solid rgba(255, 255, 255, .5);
    border-radius: 2px;
    background: linear-gradient(135deg, rgba(126, 224, 255, .8) 0%, rgba(154, 237, 255, .62) 100%);
    box-shadow: 0 2px 5px rgba(22, 54, 95, .14);
    color: #124A8A;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: .2px;
    line-height: 1.3;
    white-space: nowrap;
    backdrop-filter: blur(2.5px);
    -webkit-backdrop-filter: blur(2.5px);
    transform: translateX(-50%) rotate(-2deg);
    transition: transform .2s ease;
    pointer-events: none;
}

.history-item:hover .history-time {
    transform: translate(-50%, -3px) rotate(-2deg);
}

.avatar-preview {
    text-align: center;
    margin-bottom: 16px;
}

.dialog-label {
    margin: 12px 0 8px;
    font-size: 13px;
    color: var(--arc-text-regular);
}

.emoji-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.emoji-btn {
    width: 42px;
    height: 42px;
    border: 1px solid var(--arc-line);
    border-radius: 10px;
    background: var(--arc-paper);
    box-shadow: 2px 2px 0 rgba(25, 83, 145, .06);
    cursor: pointer;
    transition: border-color .15s ease, background .15s ease, box-shadow .15s ease;
}

.emoji-btn.is-on {
    border-color: var(--arc-blue);
    background: #E3F6FF;
    box-shadow: 2px 2px 0 var(--arc-yellow);
}

.profile-page :deep(.el-empty) {
    padding: 36px 0;
    border: 1px dashed var(--arc-line-strong);
    border-radius: 14px;
    background: rgba(255, 253, 247, .72);
}

@media (max-width: 980px) {
    .profile-card {
        grid-template-columns: 1fr;
    }

    .profile-side {
        padding: 20px 12px 8px;
    }
}

@media (max-width: 700px) {
    .menu-title {
        display: none;
    }
}

@media (max-width: 620px) {
    .profile-side {
        gap: 16px;
        padding: 18px 8px 6px;
    }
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

    .profile-card {
        padding: 10px;
    }

    .profile-tape {
        left: 22px;
        height: 26px;
        padding: 0 14px;
        font-size: 9px;
        letter-spacing: 1.2px;
    }

    .me {
        gap: 14px;
        padding: 24px 16px 22px;
    }

    .me-kicker {
        font-size: 9px;
        letter-spacing: 1.1px;
    }

    .me-name-row h3 {
        font-size: 24px;
    }

    .me-file-no {
        top: 14px;
        right: 14px;
        padding: 3px 6px;
        font-size: 8px;
    }

    .profile-side {
        padding: 16px 4px 4px;
    }

    .stat {
        padding: 8px 8px 9px 10px;
    }

    .stat b {
        font-size: 24px;
    }

    .tabs-row {
        gap: 10px;
        margin: 16px 0 12px;
    }

    .menu-tabs {
        width: 100%;
        gap: 4px;
    }

    .menu-tab {
        flex: 1 1 auto;
        justify-content: center;
        height: 34px;
        padding: 0 8px;
        gap: 4px;
        font-size: 12px;
    }

    .menu-count {
        min-width: 18px;
        height: 18px;
        padding: 0 4px;
        font-size: 10px;
    }

    .menu-actions {
        width: 100%;
        margin-left: 0;
    }

    .dish-grid {
        grid-template-columns: 1fr;
    }
}

@media (max-width: 380px) {
    .menu-tab {
        padding: 0 6px;
        gap: 3px;
    }

    .menu-count {
        min-width: 17px;
        height: 17px;
        padding: 0 3px;
    }
}

@media (max-width: 340px) {
    .menu-tab {
        padding: 0 5px;
    }
}
</style>
