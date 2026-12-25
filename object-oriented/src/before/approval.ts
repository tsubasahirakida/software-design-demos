import type { Actor, ExpenseReport } from './report.js'

export function approve(report: ExpenseReport, by: Actor): void {
  if (by.role !== 'manager') throw new Error('承認できるのは上長だけです')
  if (report.status !== 'submitted') {
    throw new Error('承認できるのは提出済みだけです')
  }
  if (report.applicantId === by.userId) {
    throw new Error('自分の申請は承認できません')
  }
  report.status = 'approved'
}
