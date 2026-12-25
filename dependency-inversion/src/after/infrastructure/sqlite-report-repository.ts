// Node.js 26.11.0 で DatabaseSync は Database に改名された。
// 型定義（@types/node）に新しい名前がないので、旧名を使う
import type { DatabaseSync } from 'node:sqlite'
import type { ReportRepository } from '../approval/ports.js'
import type { Report } from '../approval/report.js'

// 詳細の側が、承認の側のインターフェースに合わせる
export class SqliteReportRepository implements ReportRepository {
  readonly #db: DatabaseSync

  constructor(db: DatabaseSync) {
    this.#db = db
    db.exec(
      'CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, applicant_id TEXT, status TEXT)',
    )
  }

  findById(id: string): Report | undefined {
    const row = this.#db.prepare('SELECT * FROM reports WHERE id = ?').get(id)
    if (!row) return undefined
    return {
      id: String(row.id),
      applicantId: String(row.applicant_id),
      status: row.status === 'approved' ? 'approved' : 'submitted',
    }
  }

  save(report: Report): void {
    this.#db
      .prepare('INSERT OR REPLACE INTO reports VALUES (?, ?, ?)')
      .run(report.id, report.applicantId, report.status)
  }
}
