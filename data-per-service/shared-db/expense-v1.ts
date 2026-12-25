// 経費申請サービスの、最初の版の保存（説明のための小さな版）
import type { DatabaseSync } from 'node:sqlite'

export type ApprovedReport = {
  id: string
  applicantId: string
  amountYen: number
}

export function createExpenseStore(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS expense_reports (
      id TEXT PRIMARY KEY, applicant_id TEXT NOT NULL,
      amount_yen INTEGER NOT NULL, status TEXT NOT NULL
    )
  `)
  const insert = db.prepare(
    "INSERT INTO expense_reports VALUES (?, ?, ?, 'approved')",
  )
  const select = db.prepare(
    'SELECT id, applicant_id, amount_yen FROM expense_reports WHERE id = ?',
  )
  return {
    saveApproved({ id, applicantId, amountYen }: ApprovedReport) {
      insert.run(id, applicantId, amountYen)
    },
    find(id: string): ApprovedReport | undefined {
      const row = select.get(id)
      if (!row) return undefined
      return {
        id,
        applicantId: String(row.applicant_id),
        amountYen: Number(row.amount_yen),
      }
    },
  }
}

export type ExpenseStore = ReturnType<typeof createExpenseStore>
