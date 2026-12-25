// Node.js 26.11.0 で DatabaseSync は Database に改名された。
// 型定義（@types/node）に新しい名前がないので、旧名を使う
import { DatabaseSync } from 'node:sqlite'

export type Report = Readonly<{
  id: string
  applicantId: string
  status: 'submitted' | 'approved'
}>

const db = new DatabaseSync(process.env.DB_PATH ?? 'expenses.db')
db.exec(
  'CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, applicant_id TEXT, status TEXT)',
)

export function findReport(id: string): Report | undefined {
  const row = db.prepare('SELECT * FROM reports WHERE id = ?').get(id)
  if (!row) return undefined
  return {
    id: String(row.id),
    applicantId: String(row.applicant_id),
    status: row.status === 'approved' ? 'approved' : 'submitted',
  }
}

export function saveReport(report: Report): void {
  db.prepare('INSERT OR REPLACE INTO reports VALUES (?, ?, ?)').run(
    report.id,
    report.applicantId,
    report.status,
  )
}

export function closeDatabase(): void {
  db.close()
}
