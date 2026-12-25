import { err, ok, type Result } from '../result.js'
import type { Actor, ExpenseReport } from './report.js'

export type ApprovalError = 'not_manager' | 'not_submitted' | 'own_report'

export type Notification = Readonly<{ to: string; message: string }>

export type Approval = Readonly<{
  report: ExpenseReport
  notifications: readonly Notification[]
}>

// 決めるだけの関数。読み込みも、保存も、通知も、時刻の取得もしない
export function decideApproval(
  report: ExpenseReport,
  by: Actor,
  now: Date,
): Result<Approval, ApprovalError> {
  if (by.role !== 'manager') return err('not_manager')
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === by.userId) return err('own_report')

  return ok({
    report: { ...report, status: 'approved', approvedAt: now.toISOString() },
    notifications: [
      {
        to: report.applicantId,
        message: `申請 ${report.id} が承認されました`,
      },
    ],
  })
}
