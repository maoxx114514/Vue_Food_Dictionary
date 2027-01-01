// [文件说明] MySQL 连接池及查询/事务公共方法
import mysql from 'mysql2/promise'
import { env } from './env.js'

// 轮播候选池
export const pool = mysql.createPool({
  host: env.dbHost,
  port: env.dbPort,
  user: env.dbUser,
  password: env.dbPassword,
  database: env.dbName,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  dateStrings: true,
  decimalNumbers: true
})

// 执行 SQL 查询
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params)
  return rows
}

// 查询单条记录
export async function queryOne(sql, params = []) {
  const rows = await query(sql, params)
  return rows[0] || null
}

// 在事务中执行回调
export async function withTransaction(fn) {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const result = await fn(conn)
    await conn.commit()
    return result
  } catch (err) {
    try {
      await conn.rollback()
    } catch {
    }
    throw err
  } finally {
    conn.release()
  }
}

// 检查数据库连通性
export async function pingDb() {
  await pool.query('SELECT 1')
}
