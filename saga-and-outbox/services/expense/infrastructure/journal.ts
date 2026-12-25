// 出来事をメッセージに直して残し、処理した知らせの ID を覚える
import type { DatabaseSync } from 'node:sqlite'
import type { DomainEvent } from '../domain/model/events.js'
import type { Journal } from '../domain/services/ports.js'

export function createJournal(
  db: DatabaseSync,
  // 出来事ごとに何を書くかは、流れの側が決める
  react: (event: DomainEvent) => void,
): Journal {
  db.exec(
    'CREATE TABLE IF NOT EXISTS expense_processed_events (event_id TEXT PRIMARY KEY)',
  )
  const find = db.prepare(
    'SELECT 1 FROM expense_processed_events WHERE event_id = ?',
  )
  const insert = db.prepare('INSERT INTO expense_processed_events VALUES (?)')

  return {
    seen: (eventId) => find.get(eventId) !== undefined,
    record(events, handled) {
      if (handled) insert.run(handled)
      for (const event of events) react(event)
    },
  }
}
