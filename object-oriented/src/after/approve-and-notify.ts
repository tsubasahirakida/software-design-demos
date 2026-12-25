import type { Notifier } from './notifier.js'
import type { Actor, ExpenseReport } from './report.js'

// 送り先がメールかチャットかを、この関数は知らない
export function approveAndNotify(
  report: ExpenseReport,
  by: Actor,
  notifier: Notifier,
): void {
  report.approve(by)
  notifier.notify(report.applicantId, `申請 ${report.id} が承認されました`)
}
