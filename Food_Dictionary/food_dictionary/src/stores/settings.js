import { reactive, ref, toRefs } from 'vue'
import { defineStore } from 'pinia'
import { settingsApi } from '../api/settings.js'

/* ===================================================================
   系统设置（公开的 4 项）
   - siteName     站点名称
   - slogan       首页标语
   - showKcal     前台是否显示热量
   - uploadLimit  图片上传大小上限（MB）
   数据来自后端 GET /api/settings（后台「系统设置」里修改后，前台刷新即可看到）
   =================================================================== */
const DEFAULTS = {
    siteName: '一日食光',
    slogan: '今天吃什么？',
    showKcal: true,
    uploadLimit: 10
}

export const useSettingsStore = defineStore('settings', () => {
    const state = reactive({ ...DEFAULTS })
    const loaded = ref(false)

    async function load() {
        try {
            const res = await settingsApi.publicSettings()
            if (res && typeof res === 'object') {
                if (res.siteName) state.siteName = res.siteName
                if (res.slogan !== undefined) state.slogan = res.slogan
                if (res.showKcal !== undefined) state.showKcal = Boolean(res.showKcal)
                const limit = Number(res.uploadLimit)
                if (limit > 0) state.uploadLimit = limit
            }
        } catch {
            /* 后端未启动时使用默认值，不阻塞页面 */
        } finally {
            loaded.value = true
        }
    }

    return { ...toRefs(state), loaded, load }
})
