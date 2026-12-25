import type { Payee } from './payee.js'

export type Transfer = {
  account: string
  amount: number
  costCenter: string
}

export function createTransfer(amount: number, payee: Payee): Transfer {
  return {
    account: payee.bankAccount,
    amount,
    costCenter: payee.costCenter,
  }
}
