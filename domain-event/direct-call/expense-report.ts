// 悪い例：集約が、支払いと通知を直接呼ぶ
import type { Notifier } from '../src/domain/services/ports.js'
import type { Payments } from '../src/payment/payments.js'

export class DirectCallReport {
  #status: 'submitted' | 'approved' = 'submitted'
  readonly #payments: Payments
  readonly #notifier: Notifier

  constructor(payments: Payments, notifier: Notifier) {
    this.#payments = payments
    this.#notifier = notifier
  }

  get status() {
    return this.#status
  }

  approve() {
    this.#status = 'approved'
    // まだ保存していないのに、支払いと通知が動く
    this.#payments.onReportApproved({
      type: 'expense.report_approved',
      version: 1,
      eventId: '1/0/ReportApproved',
      reportId: '1',
      applicantId: 'sato',
      amountYen: 1200,
    })
    this.#notifier.send('sato さん', '申請 1 が承認されました')
  }
}
