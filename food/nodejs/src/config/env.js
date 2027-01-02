// [文件说明] 读取 .env 配置（端口、数据库、JWT、上传大小限制）
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

// 当前文件所在目录
const here = path.dirname(fileURLToPath(import.meta.url))
// 项目根目录
const root = path.resolve(here, '../..')
dotenv.config({ path: path.join(root, '.env') })

// 读取数值型环境变量
function num(value, fallback) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

// 后端项目根目录
export const rootDir = root

// 环境变量配置对象
export const env = {
  port: num(process.env.PORT, 3000),
  dbHost: process.env.DB_HOST || '127.0.0.1',
  dbPort: num(process.env.DB_PORT, 3306),
  dbUser: process.env.DB_USER || 'root',
  dbPassword: process.env.DB_PASSWORD || '',
  dbName: process.env.DB_NAME || 'food_dictionary',
  jwtSecret: process.env.JWT_SECRET || 'food_dictionary_dev_secret',
  jwtUserExpires: process.env.JWT_USER_EXPIRES || '7d',
  jwtAdminExpires: process.env.JWT_ADMIN_EXPIRES || '12h',
  corsOrigins: String(process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}
