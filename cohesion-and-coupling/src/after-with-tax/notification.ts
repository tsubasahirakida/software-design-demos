import { formatYen } from './format.js'
import { totalOf, type ExpenseReport } from './report.js'

export function approvedMessage(report: ExpenseReport): string {
  return `${report.applicantId} さんへ: 申請 ${report.id}（${formatYen(totalOf(report))}）が承認されました`
}
