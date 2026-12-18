import { createApp } from './app.js'
import { env } from './config/env.js'
import { pingDb, pool } from './config/db.js'

const app = createApp()

async function start() {
  try {
    await pingDb()
  } catch (err) {
    console.error(
      `[backend] 无法连接 MySQL（${env.dbHost}:${env.dbPort}/${env.dbName}）：${err.code || err.message}`
    )
    console.error('[backend] 请确认 phpStudy 中的 MySQL 已启动，且 backend/.env 的数据库配置正确。')
    process.exit(1)
  }

  const server = app.listen(env.port, () => {
    console.log(`[backend] Food Dictionary API 已启动：http://localhost:${env.port}`)
    console.log(
      `[backend] 数据库：${env.dbHost}:${env.dbPort}/${env.dbName}；允许跨域来源：${env.corsOrigins.join(', ') || '(任意)'}`
    )
  })

  const shutdown = () => {
    server.close(async () => {
      try {
        await pool.end()
      } catch {
        // 忽略关闭连接池错误
      }
      process.exit(0)
    })
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

start()
