import type { ExpenseReport } from './report.js'

export function paymentAmount(report: ExpenseReport): number {
  if (report.status !== 'approved') throw new Error('支払えません')
  return report.items.reduce(
    (sum, item) =>
      sum + item.amount + Math.floor((item.amount * item.taxRate) / 100),
    0,
  )
}
