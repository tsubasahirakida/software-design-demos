// オーケストレーション：経費申請の中の調整役が、次の一手を指示して記録する
import type { DatabaseSync } from 'node:sqlite'
import type { Message } from '../../../platform/outbox.js'
import type { DomainEvent } from '../domain/model/events.js'
import { notificationMessage } from './notification-message.js'

export function createOrchestration(
  db: DatabaseSync,
  add: (message: Message) => void,
) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS expense_sagas (
      approval_id TEXT PRIMARY KEY, report_id TEXT NOT NULL, state TEXT NOT NULL
    )
  `)
  const begin = db.prepare(
    "INSERT INTO expense_sagas VALUES (?, ?, 'waiting_payment')",
  )
  const finish = db.prepare(
    `UPDATE expense_sagas SET state = ?
     WHERE report_id = ? AND state = 'waiting_payment'`,
  )

  // 申請の保存と同じトランザクションの中で呼ばれる
  return (event: DomainEvent) => {
    add(notificationMessage(event))
    // begin と finish は、進み具合の表 expense_sagas を書く SQL
    switch (event.type) {
      case 'ReportApproved':
        begin.run(event.eventId, event.reportId)
        // 出来事ではなく、支払いへの指示（コマンド）
        add({
          topic: 'payment.create',
          body: {
            type: 'payment.create',
            version: 1,
            commandId: event.eventId,
            reportId: event.reportId,
            payeeId: event.applicantId,
            amountYen: event.amountYen,
          },
        })
        break
      case 'ReportPaid':
        finish.run('paid', event.reportId)
        break
      case 'ReportApprovalRevoked':
        finish.run('compensated', event.reportId)
        break
    }
  }
}
