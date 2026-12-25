import type { DatabaseSync } from 'node:sqlite'
import type { MonthlyTotal } from '../application/report-queries.js'

// 承認済みと支払い済みの明細を、月・申請者・費目で合計する
const MONTHLY_TOTALS = `
  SELECT substr(i.date, 1, 7) AS month, r.applicant_id, i.category,
    SUM(i.amount) AS total
  FROM expense_reports r JOIN expense_report_items i ON i.report_id = r.id
  WHERE r.status IN ('approved', 'paid')
  GROUP BY month, r.applicant_id, i.category
  ORDER BY month, r.applicant_id, i.category
`

export function selectMonthlyTotals(db: DatabaseSync): MonthlyTotal[] {
  return db
    .prepare(MONTHLY_TOTALS)
    .all()
    .map((row) => ({
      month: String(row.month),
      applicantId: String(row.applicant_id),
      category: String(row.category),
      total: Number(row.total),
    }))
}
