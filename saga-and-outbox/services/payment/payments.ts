// 支払いのコンテキスト。経費申請から知るのは、公表された形だけ
import type { DatabaseSync } from 'node:sqlite'
import type { Message } from '../../platform/outbox.js'
import type { PaymentRequest } from './requests.js'

export type Payment = {
  reportId: string
  payeeId: string
  amountYen: number
  status: 'requested' | 'completed' | 'failed'
}

export type PayFailure = 'not_accounting' | 'not_payable'

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS payment_payments (
    payment_id INTEGER PRIMARY KEY, report_id TEXT NOT NULL,
    payee_id TEXT NOT NULL, amount_yen INTEGER NOT NULL, status TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS payment_processed_events (
    event_id TEXT PRIMARY KEY
  );
`

export function createPayments(
  db: DatabaseSync,
  // 支払いの結果の知らせを Outbox に積む。トランザクションの中で呼ぶ
  add: (message: Message) => void,
  {
    idempotent = true,
    rejects = () => false,
  }: {
    // false にすると、同じ依頼が届くたびに支払いを作る
    idempotent?: boolean
    // 銀行が振込を断る相手（偽の銀行）
    rejects?: (payeeId: string) => boolean
  } = {},
) {
  db.exec(SCHEMA)
  const remember = db.prepare(
    'INSERT OR IGNORE INTO payment_processed_events VALUES (?)',
  )
  const insert = db.prepare(
    `INSERT INTO payment_payments (report_id, payee_id, amount_yen, status)
     VALUES (?, ?, ?, 'requested')`,
  )
  const findRequested = db.prepare(
    `SELECT * FROM payment_payments
     WHERE report_id = ? AND status = 'requested'`,
  )
  const finish = db.prepare(
    'UPDATE payment_payments SET status = ? WHERE payment_id = ?',
  )
  const all = db.prepare('SELECT * FROM payment_payments ORDER BY payment_id')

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
    create(request: PaymentRequest) {
      // 処理済みの記録と支払いの作成を、1つのトランザクションにする
      transaction(() => {
        const first = remember.run(request.id).changes === 1
        if (first || !idempotent) {
          insert.run(request.reportId, request.payeeId, request.amountYen)
        }
      })
    },

    pay(
      reportId: string,
      role: string,
    ): { status: 'completed' | 'failed' } | { failure: PayFailure } {
      if (role !== 'accounting') return { failure: 'not_accounting' }
      const payment = findRequested.get(reportId)
      if (!payment) return { failure: 'not_payable' }

      // 本物は、ここで銀行の API を呼ぶ
      const payeeId = String(payment.payee_id)
      const status = rejects(payeeId) ? 'failed' : 'completed'
      const event = {
        type: `payment.${status}`,
        version: 1,
        // 申請ではなく支払いの番号を使う。出し直した分と区別できる
        eventId: `payment/${Number(payment.payment_id)}/${status}`,
        reportId,
        payeeId,
        ...(status === 'failed' && { reason: 'transfer_rejected' }),
      }
      transaction(() => {
        finish.run(status, Number(payment.payment_id))
        add({ topic: event.type, body: event })
      })
      return { status }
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
