import { err, ok, type Result } from '../result.js'
import {
  decideApproval,
  type ApprovalError,
  type Notification,
} from './decide-approval.js'
import type { Actor, ExpenseReport } from './report.js'

export type Dependencies = Readonly<{
  reports: Map<string, ExpenseReport>
  notify: (notification: Notification) => void
  now: () => Date
}>

// 実行する関数。読み込み、判定の呼び出し、保存、通知の順に並べるだけ
export function approve(
  { reports, notify, now }: Dependencies,
  reportId: string,
  by: Actor,
): Result<ExpenseReport, ApprovalError | 'not_found'> {
  const report = reports.get(reportId)
  if (!report) return err('not_found')

  const decision = decideApproval(report, by, now())
  if (!decision.ok) return decision

  reports.set(reportId, decision.value.report)
  decision.value.notifications.forEach(notify)
  return ok(decision.value.report)
}
