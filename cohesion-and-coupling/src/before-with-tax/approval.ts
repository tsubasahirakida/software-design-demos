import type { ExpenseReport } from './report.js'
import { approvedMessage, canApprove } from './utils.js'

export function approve(report: ExpenseReport, approverId: string): string {
  if (!canApprove(report, approverId)) throw new Error('承認できません')
  report.status = 'approved'

  // 申請の中身（items の形）を直接なめて、合計を出している
  let total = 0
  for (const item of report.items) {
    total += item.amount + Math.floor((item.amount * item.taxRate) / 100)
  }

  return approvedMessage(report, total)
}
