// 支払いのコンテキスト。経費申請から知るのは、公表された形だけ
import type { PublishedReportApproved } from '../published.js'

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

export function createPayments(
  onCompleted: (event: PaymentCompleted) => Promise<void>,
) {
  const payments = new Map<string, Payment>()
  // 処理した出来事の ID。同じ出来事が2回届いても、支払いは1つ
  const processed = new Set<string>()

  return {
    onReportApproved(event: PublishedReportApproved) {
      if (processed.has(event.eventId)) return
      processed.add(event.eventId)
      payments.set(event.reportId, {
        reportId: event.reportId,
        payeeId: event.applicantId,
        amountYen: event.amountYen,
        status: 'requested',
      })
    },

    // 振込そのもの（銀行 API の呼び出し）は省く
    async pay(reportId: string, role: string): Promise<PayFailure | undefined> {
      if (role !== 'accounting') return 'not_accounting'
      const payment = payments.get(reportId)
      if (payment?.status !== 'requested') return 'not_payable'
      payment.status = 'completed'
      await onCompleted({ reportId, payeeId: payment.payeeId })
      return undefined
    },

    list: (): Payment[] => [...payments.values()].map((p) => ({ ...p })),
  }
}

export type Payments = ReturnType<typeof createPayments>
