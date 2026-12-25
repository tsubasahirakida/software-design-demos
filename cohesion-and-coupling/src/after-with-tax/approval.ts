import { approvedMessage } from './notification.js'
import { canApprove, type ExpenseReport } from './report.js'

export function approve(report: ExpenseReport, approverId: string): string {
  if (!canApprove(report, approverId)) throw new Error('承認できません')
  report.status = 'approved'
  return approvedMessage(report)
}
