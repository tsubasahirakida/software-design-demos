import type { Result } from '../../shared/result.js'

// 支払いのコンテキストの言葉で書いた、銀行への窓口
export type BankAccount = { branch: string; number: string }

export type TransferRequest = {
  paymentId: string
  account: BankAccount
  amountYen: number
}

export type TransferFailure = 'unknown_account' | 'bank_unavailable'

export type Bank = {
  transfer(
    request: TransferRequest,
  ): Result<{ receiptNo: string }, TransferFailure>
}
