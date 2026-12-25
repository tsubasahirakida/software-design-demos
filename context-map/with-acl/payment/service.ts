import type { ReportApproved } from '../expense/published.js'
import type { NotificationService } from '../notification/index.js'
import type { Bank, BankAccount, TransferFailure } from './bank.js'
import { err, type Result } from '../../shared/result.js'

export type Payee = { employeeId: string; account: BankAccount }

export function createPaymentService(deps: {
  payees: Map<string, Payee>
  bank: Bank
  notification: NotificationService
}) {
  return {
    pay(
      event: ReportApproved,
    ): Result<{ receiptNo: string }, TransferFailure | 'no_payee'> {
      // 公表された言語を、支払いの言葉（支払先と金額）に読み替える
      const payee = deps.payees.get(event.applicantId)
      if (!payee) return err('no_payee')
      const result = deps.bank.transfer({
        paymentId: `pay-${event.reportId}`,
        account: payee.account,
        amountYen: event.amountYen,
      })
      if (result.ok) {
        deps.notification.notify({
          recipientId: payee.employeeId,
          message: `申請 ${event.reportId} の支払いを受け付けました`,
        })
      }
      return result
    },
  }
}
