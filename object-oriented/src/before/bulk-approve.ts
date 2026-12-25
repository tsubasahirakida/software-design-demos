import type { Actor, ExpenseReport } from './report.js'

// あとから足した一括承認。状態を直接書き換えていて、本人の確認を忘れている
export function bulkApprove(reports: ExpenseReport[], by: Actor): void {
  if (by.role !== 'manager') throw new Error('承認できるのは上長だけです')
  for (const report of reports) {
    if (report.status === 'submitted') report.status = 'approved'
  }
}
