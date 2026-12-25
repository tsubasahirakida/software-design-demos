// Node.js 26.11.0 で DatabaseSync は Database に改名された。
// 型定義（@types/node）に新しい名前がないので、旧名を使う
import type { DatabaseSync } from 'node:sqlite'
import type { ReportStorage } from './report-storage.js'

export class SqliteStorage implements ReportStorage {
  readonly #db: DatabaseSync

  constructor(db: DatabaseSync) {
    this.#db = db
  }

  runQuery(sql: string, ...params: string[]): Record<string, unknown>[] {
    return this.#db.prepare(sql).all(...params)
  }

  execute(sql: string, ...params: string[]): void {
    this.#db.prepare(sql).run(...params)
  }
}
