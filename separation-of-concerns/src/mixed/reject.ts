import { err, ok, type Result } from '../result.js'
import { checkReject } from './check-reject.js'
import type { Actor, ExpenseReport, RejectError } from './report.js'

export type Dependencies = {
  reports: Map<string, ExpenseReport>
  notify: (to: string, message: string) => void
}

// 外とのやり取りだけ。ルールは checkReject に聞く
export function reject(
  { reports, notify }: Dependencies,
  reportId: string,
  by: Actor,
  reason: string,
): Result<void, RejectError | 'not_found'> {
  const report = reports.get(reportId)
  if (!report) return err('not_found')

  const checked = checkReject(report, by, reason)
  if (!checked.ok) return checked

  reports.set(reportId, checked.value)
  notify(report.applicantId, '差し戻されました')
  return ok(undefined)
}
