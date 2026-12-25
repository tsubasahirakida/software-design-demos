// サービスごとに別の SQLite ファイルを開く。置き場所は起動役が渡す
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export function openDatabase(service: string): DatabaseSync {
  const dir = process.env.DATA_DIR
  const file = dir ? join(dir, `${service}.db`) : ':memory:'
  // デモの確認で別のプロセスが読んでいる間は、少し待つ
  return new DatabaseSync(file, { timeout: 2000 })
}
