import { formatYen } from './format.js'
import { totalOf, type ExpenseReport } from './report.js'

export function listRows(reports: ExpenseReport[]): string[] {
  return reports.map(
    (report) =>
      `${report.id} ${report.applicantId} ${formatYen(totalOf(report))}`,
  )
}
