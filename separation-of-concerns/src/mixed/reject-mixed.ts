import { err, ok, type Result } from '../result.js'
import type { Actor, ExpenseReport, RejectError } from './report.js'

export const reports = new Map<string, ExpenseReport>()

// 読み込み、ルールの判定、保存、通知が、1つの関数にある
export function reject(
  reportId: string,
  by: Actor,
  reason: string,
): Result<void, RejectError | 'not_found'> {
  const report = reports.get(reportId)
  if (!report) return err('not_found')
  if (by.role !== 'manager') return err('not_manager')
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === by.userId) return err('own_report')
  if (reason.trim() === '') return err('no_reason')

  reports.set(reportId, {
    ...report,
    status: 'rejected',
    rejectReason: reason,
  })
  console.log(`[通知] ${report.applicantId} さんへ: 差し戻されました`)
  return ok(undefined)
}
