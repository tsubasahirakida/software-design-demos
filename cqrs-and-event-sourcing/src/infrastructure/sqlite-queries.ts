import type { DatabaseSync } from 'node:sqlite'
import type { ReportQueries } from '../application/report-queries.js'
import type { Status } from '../domain/model/expense-report.js'
import { selectMonthlyTotals } from './monthly-totals-sql.js'

// 申請者の名前は、組織のコンテキストから受け取った写しとする
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS applicants (id TEXT PRIMARY KEY, name TEXT NOT NULL);
`

const LIST = `
  SELECT r.id, r.applicant_id, r.status, COALESCE(SUM(i.amount), 0) AS total
  FROM reports r LEFT JOIN report_items i ON i.report_id = r.id
  GROUP BY r.id ORDER BY r.rowid
`

const PENDING = `
  SELECT r.id, COALESCE(a.name, r.applicant_id) AS name, r.status,
    SUM(i.amount) AS total
  FROM reports r
  JOIN report_items i ON i.report_id = r.id
  LEFT JOIN applicants a ON a.id = r.applicant_id
  WHERE r.status IN ('submitted', 'awaiting_accounting')
  GROUP BY r.id ORDER BY r.rowid
`

// 読む側は、同じテーブルを SQL で直接読む。集約は組み立てない
export function createSqliteQueries(db: DatabaseSync): ReportQueries {
  db.exec(SCHEMA)

  return {
    list: () =>
      Promise.try(() =>
        db
          .prepare(LIST)
          .all()
          .map((row) => ({
            id: String(row.id),
            applicantId: String(row.applicant_id),
            status: String(row.status) as Status,
            total: Number(row.total),
          })),
      ),
    pendingApprovals: () =>
      Promise.try(() =>
        db
          .prepare(PENDING)
          .all()
          .map((row) => ({
            id: String(row.id),
            applicantName: String(row.name),
            status: String(row.status) as Status,
            total: Number(row.total),
          })),
      ),
    monthlyTotals: () => Promise.try(() => selectMonthlyTotals(db)),
  }
}
