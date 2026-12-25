// 出来事は足すだけ。更新も削除もしない
import type { DatabaseSync } from 'node:sqlite'
import type { ReportEvent } from './events.js'
import { upcast } from './upcast.js'

export function createEventStore(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      stream_id TEXT NOT NULL, version INTEGER NOT NULL,
      type TEXT NOT NULL, data TEXT NOT NULL,
      PRIMARY KEY (stream_id, version)
    )
  `)
  const insert = db.prepare('INSERT INTO events VALUES (?, ?, ?, ?)')

  const parse = (row: Record<string, unknown>) =>
    upcast(JSON.parse(String(row.data)) as ReportEvent)

  return {
    load: (streamId: string): ReportEvent[] =>
      db
        .prepare('SELECT data FROM events WHERE stream_id = ? ORDER BY version')
        .all(streamId)
        .map(parse),

    loadAll: () =>
      db
        .prepare('SELECT stream_id, data FROM events ORDER BY rowid')
        .all()
        .map((row) => ({ streamId: String(row.stream_id), event: parse(row) })),

    // 読んだ時点の版を渡す。ほかの操作が先に足していたら主キーで衝突する
    append(
      streamId: string,
      expectedVersion: number,
      events: readonly ReportEvent[],
    ): 'ok' | 'conflict' {
      db.exec('BEGIN IMMEDIATE')
      try {
        events.forEach((event, i) => {
          const data = JSON.stringify(event)
          insert.run(streamId, expectedVersion + i + 1, event.type, data)
        })
        db.exec('COMMIT')
        return 'ok'
      } catch (error) {
        if (db.isTransaction) db.exec('ROLLBACK')
        if (String(error).includes('UNIQUE constraint')) return 'conflict'
        throw error
      }
    },
  }
}
