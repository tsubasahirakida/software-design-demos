import type { DatabaseSync } from 'node:sqlite'
import type {
  ApplicantNames,
  ReportQueries,
} from '../application/report-queries.js'
import type { Status } from '../domain/model/expense-report.js'
import { selectMonthlyTotals } from './monthly-totals-sql.js'

const LIST = `
  SELECT r.id, r.applicant_id, r.status, COALESCE(SUM(i.amount), 0) AS total
  FROM expense_reports r
  LEFT JOIN expense_report_items i ON i.report_id = r.id
  GROUP BY r.id ORDER BY r.rowid
`

// 申請者の名前は組織モジュールのもの。ここでは JOIN しない
const PENDING = `
  SELECT r.id, r.applicant_id, r.status, SUM(i.amount) AS total
  FROM expense_reports r
  JOIN expense_report_items i ON i.report_id = r.id
  WHERE r.status IN ('submitted', 'awaiting_accounting')
  GROUP BY r.id ORDER BY r.rowid
`

// 読む側は、同じテーブルを SQL で直接読む。集約は組み立てない
export function createSqliteQueries(
  db: DatabaseSync,
  namesOf: ApplicantNames,
): ReportQueries {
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
    async pendingApprovals() {
      const rows = db.prepare(PENDING).all()
      // 読み取り側で、組織モジュールの答えと合成する
      const names = await namesOf([
        ...new Set(rows.map((row) => String(row.applicant_id))),
      ])
      return rows.map((row) => ({
        id: String(row.id),
        applicantName:
          names.get(String(row.applicant_id)) ?? String(row.applicant_id),
        status: String(row.status) as Status,
        total: Number(row.total),
      }))
    },
    monthlyTotals: () => Promise.try(() => selectMonthlyTotals(db)),
  }
}
