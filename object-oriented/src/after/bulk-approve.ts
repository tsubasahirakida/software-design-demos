import type { Actor, ExpenseReport } from './report.js'

// 承認できるかどうかは申請に聞く。できなかった申請の id を返す
export function bulkApprove(reports: ExpenseReport[], by: Actor): string[] {
  const skipped: string[] = []
  for (const report of reports) {
    if (report.approvalBlocker(by)) skipped.push(report.id)
    else report.approve(by)
  }
  return skipped
}
