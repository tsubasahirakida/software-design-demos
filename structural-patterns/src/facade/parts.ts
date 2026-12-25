// 支払いの依頼に使う3つの部品
export type Account = { bank: string; number: string }

export const createAccountDirectory = (accounts: Record<string, Account>) => ({
  find: (userId: string): Account | undefined => accounts[userId],
})

export const createTransferScheduler = (log: (line: string) => void) => {
  let sequence = 0
  return {
    reserve(account: Account, amount: number): string {
      sequence += 1
      log(`[振込予約] ${account.bank} ${account.number} へ ${amount} 円`)
      return `T${sequence}`
    },
  }
}

export const createPaymentLedger = (log: (line: string) => void) => ({
  record(reportId: string, transferId: string): void {
    log(`[記録] 申請 ${reportId} の振込は ${transferId}`)
  },
})
