// 支払いサービス。経費申請のテーブルを直接読む（悪い例）
import type { DatabaseSync } from 'node:sqlite'

export function payableReports(db: DatabaseSync) {
  return db
    .prepare(
      `SELECT id, applicant_id, amount_yen FROM expense_reports
       WHERE status = 'approved'`,
    )
    .all()
    .map((row) => ({
      reportId: String(row.id),
      payeeId: String(row.applicant_id),
      amountYen: Number(row.amount_yen),
    }))
}
