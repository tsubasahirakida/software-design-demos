// 支払いのコンテキスト。経費申請から知るのは、公表された形だけ
import type { DatabaseSync } from 'node:sqlite'
import type { PublishedReportApproved } from '../expense/index.js'

export type Payment = {
  reportId: string
  payeeId: string
  amountYen: number
  status: 'requested' | 'completed'
}

export type PaymentCompleted = {
  reportId: string
  payeeId: string
}

export type PayFailure = 'not_accounting' | 'not_payable'

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS payment_payments (
    report_id TEXT PRIMARY KEY, payee_id TEXT NOT NULL,
    amount_yen INTEGER NOT NULL, status TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS payment_processed_events (
    event_id TEXT PRIMARY KEY
  );
`

export function createPayments(
  db: DatabaseSync,
  onCompleted: (event: PaymentCompleted) => Promise<void>,
) {
  db.exec(SCHEMA)
  const remember = db.prepare(
    'INSERT OR IGNORE INTO payment_processed_events VALUES (?)',
  )
  const request = db.prepare(
    "INSERT OR REPLACE INTO payment_payments VALUES (?, ?, ?, 'requested')",
  )
  const find = db.prepare(
    'SELECT * FROM payment_payments WHERE report_id = ? AND status = ?',
  )
  const complete = db.prepare(
    "UPDATE payment_payments SET status = 'completed' WHERE report_id = ?",
  )
  const all = db.prepare('SELECT * FROM payment_payments ORDER BY rowid')

  return {
    onReportApproved(event: PublishedReportApproved) {
      // 処理済みの記録と支払いの作成を、1つのトランザクションにする
      db.exec('BEGIN IMMEDIATE')
      try {
        // 同じ出来事が2回届いても、支払いは1つ
        if (remember.run(event.eventId).changes === 1) {
          request.run(event.reportId, event.applicantId, event.amountYen)
        }
        db.exec('COMMIT')
      } catch (error) {
        if (db.isTransaction) db.exec('ROLLBACK')
        throw error
      }
    },

    // 振込そのもの（銀行 API の呼び出し）は省く
    async pay(reportId: string, role: string): Promise<PayFailure | undefined> {
      if (role !== 'accounting') return 'not_accounting'
      const payment = find.get(reportId, 'requested')
      if (!payment) return 'not_payable'
      complete.run(reportId)
      await onCompleted({ reportId, payeeId: String(payment.payee_id) })
      return undefined
    },

    list: (): Payment[] =>
      all.all().map((row) => ({
        reportId: String(row.report_id),
        payeeId: String(row.payee_id),
        amountYen: Number(row.amount_yen),
        status: String(row.status) as Payment['status'],
      })),
  }
}

export type Payments = ReturnType<typeof createPayments>
