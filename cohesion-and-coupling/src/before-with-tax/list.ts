import type { ExpenseReport } from './report.js'
import { formatYen } from './utils.js'

export function listRows(reports: ExpenseReport[]): string[] {
  return reports.map((report) => {
    const total = report.items.reduce(
      (sum, item) =>
        sum + item.amount + Math.floor((item.amount * item.taxRate) / 100),
      0,
    )
    return `${report.id} ${report.applicantId} ${formatYen(total)}`
  })
}
