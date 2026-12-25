// 第37章の支払いモジュールを写して、知らせの受け方と出し方だけを変えた版
import type { DatabaseSync } from 'node:sqlite'
import type { ReportApproved } from './report-approved.js'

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
  // 支払いの保存と同じトランザクションの中で呼ぶ
  onCompleted: (event: PaymentCompleted) => void,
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

  function transaction(run: () => void) {
    db.exec('BEGIN IMMEDIATE')
    try {
      run()
      db.exec('COMMIT')
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK')
      throw error
    }
  }

  return {
    onReportApproved(event: ReportApproved) {
      transaction(() => {
        if (remember.run(event.eventId).changes === 1) {
          request.run(event.reportId, event.applicantId, event.amountYen)
        }
      })
    },

    pay(reportId: string, role: string): PayFailure | undefined {
      if (role !== 'accounting') return 'not_accounting'
      const payment = find.get(reportId, 'requested')
      if (!payment) return 'not_payable'
      transaction(() => {
        complete.run(reportId)
        onCompleted({ reportId, payeeId: String(payment.payee_id) })
      })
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
