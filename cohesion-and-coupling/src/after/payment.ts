import { totalOf, type ExpenseReport } from './report.js'

export function paymentAmount(report: ExpenseReport): number {
  if (report.status !== 'approved') throw new Error('支払えません')
  return totalOf(report)
}
