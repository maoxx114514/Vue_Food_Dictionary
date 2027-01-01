// [文件说明] 后台通用工具：数据规范化、提交数据整理及登录信息存储
// 接口基础地址
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
// 可选菜品图标
export const ICON_OPTIONS = ['/icons/1f373.svg','/icons/1f372.svg','/icons/1f35c.svg','/icons/1f957.svg','/icons/1f35b.svg','/icons/1f958.svg','/icons/1f357.svg','/icons/1f41f.svg','/icons/1f966.svg','/icons/1f370.svg','/icons/1f963.svg','/icons/1f35d.svg']
// 把相对资源路径拼成可访问地址
export function assetUrl(v){ if(!v)return ''; const t=String(v); if(/^(https?:|data:|\/)/.test(t))return t; return API_BASE+'/'+t.replace(/^\/+/,'') }
// 把接口菜品整理成卡片/详情可用的格式
export function normalizeDish(d){ if(!d)return null; const icon=d.icon||'/icons/1f37d.svg'; const image=d.imageUrl?assetUrl(d.imageUrl):''; return {...d,icon,imagePath:image,imageUrl:image||assetUrl(icon),time:d.time||('约'+(d.minutes||0)+'分钟'),scenes:Array.isArray(d.scenes)?d.scenes:[],materials:Array.isArray(d.materials)?d.materials:[],steps:Array.isArray(d.steps)?d.steps:[],tips:Array.isArray(d.tips)?d.tips:[]} }
// 把接口食谱整理成页面可用格式
export function normalizeSubmission(d){ if(!d)return null; const icon=d.icon||'/icons/1f37d.svg'; const imagePath=d.imageUrl?assetUrl(d.imageUrl):''; const raw=Array.isArray(d.materialItems)&&d.materialItems.length?d.materialItems:(Array.isArray(d.materials)?d.materials:[]); const materialItems=raw.map(m=>typeof m==='string'?{name:m,amount:''}:{name:String(m?.name??''),amount:String(m?.amount??'')}).filter(m=>m.name||m.amount); return {...d,icon,imagePath,imageUrl:imagePath||assetUrl(icon),scenes:Array.isArray(d.scenes)?d.scenes:[],materials:materialItems.map(m=>(m.name+' '+m.amount).trim()).filter(Boolean),materialItems,steps:Array.isArray(d.steps)?d.steps:[],tips:Array.isArray(d.tips)?d.tips:[]} }
// 整理管理员接口数据
export function normalizeAdmin(r){ if(!r)return null; return {...r,name:r.displayName||r.name||r.username||'',displayName:r.displayName||r.name||r.username||'',status:r.status!==undefined?Boolean(r.status):true} }
// 整理前台用户接口数据
export function normalizeAppUser(r){ if(!r)return null; return {...r,status:r.enabled!==undefined?Boolean(r.enabled):Boolean(r.status),uploadedCount:Number(r.uploadedCount||0)} }
// 把后台菜品表单整理为提交数据
export function dishPayload(f){ const materials=(f.materials||[]).map(m=>typeof m==='object'?{name:String(m.name||'').trim(),amount:String(m.amount||'').trim()}:{name:String(m).trim(),amount:''}).filter(m=>m.name); const clean=l=>(l||[]).map(x=>typeof x==='object'?String(x.text??x.name??x.content??'').trim():String(x).trim()).filter(Boolean); return {name:String(f.name||'').trim(),icon:f.icon||'/icons/1f373.svg',imageUrl:String(f.imageUrl||'').trim(),kcal:Number(f.kcal)||0,minutes:Number(f.minutes)||1,flavor:f.flavor,scenes:f.scenes||[],materials,steps:clean(f.steps),tips:clean(f.tips),isOnShelf:!!f.status} }

// 本地存储中的 token 字段名
const TOKEN_KEY='token', ADMIN_KEY='admin'
// 读取本地登录令牌
export function getToken(){ return localStorage.getItem(TOKEN_KEY)||'' }
// 保存登录令牌和管理员信息
export function setLogin(token, admin){ localStorage.setItem(TOKEN_KEY,token); localStorage.setItem(ADMIN_KEY,JSON.stringify(admin||null)) }
// 读取本地缓存的管理员信息
export function getCurrentAdmin(){ try{ return JSON.parse(localStorage.getItem(ADMIN_KEY)||'null') }catch{ return null } }
// 保存管理员信息到本地
export function setCurrentAdmin(admin){ localStorage.setItem(ADMIN_KEY,JSON.stringify(admin||null)) }
// 清除本地登录信息
export function clearLogin(){ localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(ADMIN_KEY) }
