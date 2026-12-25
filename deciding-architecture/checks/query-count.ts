// 処理の間に、この DB で実行された SELECT を集める。
// 'sqlite.db.query' は Node.js 26.8.0 で入った実験的な診断チャンネル
import { subscribe, unsubscribe } from 'node:diagnostics_channel'
import type { DatabaseSync } from 'node:sqlite'

export async function selectsDuring(
  db: DatabaseSync,
  run: () => Promise<unknown>,
): Promise<string[]> {
  const selects: string[] = []
  const record = (message: unknown) => {
    const { sql, database } = message as { sql: string; database: unknown }
    if (database === db && /^\s*SELECT\b/i.test(sql)) selects.push(sql)
  }

  subscribe('sqlite.db.query', record)
  try {
    await run()
  } finally {
    unsubscribe('sqlite.db.query', record)
  }
  return selects
}
