// Facade：3つの部品の使い方を、1つの窓口の後ろに置く
import { err, ok, type Result } from '../result.js'
import type {
  createAccountDirectory,
  createPaymentLedger,
  createTransferScheduler,
} from './parts.js'

export type ApprovedReport = {
  id: string
  applicantId: string
  status: 'submitted' | 'approved'
  total: number
}

export type PaymentError = 'not_approved' | 'no_account'

export function createPaymentService(
  accounts: ReturnType<typeof createAccountDirectory>,
  transfers: ReturnType<typeof createTransferScheduler>,
  ledger: ReturnType<typeof createPaymentLedger>,
) {
  return {
    requestPayment(report: ApprovedReport): Result<string, PaymentError> {
      if (report.status !== 'approved') return err('not_approved')
      const account = accounts.find(report.applicantId)
      if (!account) return err('no_account')

      const transferId = transfers.reserve(account, report.total)
      ledger.record(report.id, transferId)
      return ok(transferId)
    },
  }
}
