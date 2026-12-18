import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
dotenv.config({ path: path.join(root, '.env') })

function num(value, fallback) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export const rootDir = root
export const uploadDir = path.join(root, 'uploads')

export const env = {
  port: num(process.env.PORT, 3000),
  dbHost: process.env.DB_HOST || '127.0.0.1',
  dbPort: num(process.env.DB_PORT, 3308),
  dbUser: process.env.DB_USER || 'root',
  dbPassword: process.env.DB_PASSWORD || '',
  dbName: process.env.DB_NAME || 'food_dictionary',
  jwtSecret: process.env.JWT_SECRET || 'food_dictionary_dev_secret',
  jwtUserExpires: process.env.JWT_USER_EXPIRES || '7d',
  jwtAdminExpires: process.env.JWT_ADMIN_EXPIRES || '12h',
  corsOrigins: String(process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  uploadMaxMb: num(process.env.UPLOAD_MAX_MB, 10)
}
