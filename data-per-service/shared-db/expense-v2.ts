// 経費申請サービスの次の版。列の名前を applicant_id から requester_id に変えた
import type { DatabaseSync } from 'node:sqlite'
import type { ApprovedReport, ExpenseStore } from './expense-v1.js'

export function createExpenseStore(db: DatabaseSync): ExpenseStore {
  // 経費申請のデプロイで流すマイグレーション
  db.exec(
    'ALTER TABLE expense_reports RENAME COLUMN applicant_id TO requester_id',
  )
  const insert = db.prepare(
    "INSERT INTO expense_reports VALUES (?, ?, ?, 'approved')",
  )
  const select = db.prepare(
    'SELECT id, requester_id, amount_yen FROM expense_reports WHERE id = ?',
  )
  // 経費申請のほかのコードから見える形（ApprovedReport）は、変わらない
  return {
    saveApproved({ id, applicantId, amountYen }: ApprovedReport) {
      insert.run(id, applicantId, amountYen)
    },
    find(id: string): ApprovedReport | undefined {
      const row = select.get(id)
      if (!row) return undefined
      return {
        id,
        applicantId: String(row.requester_id),
        amountYen: Number(row.amount_yen),
      }
    },
  }
}
