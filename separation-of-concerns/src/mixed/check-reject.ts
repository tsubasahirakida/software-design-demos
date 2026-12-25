import { err, ok, type Result } from '../result.js'
import type { Actor, ExpenseReport, RejectError } from './report.js'

// 業務のルールだけ。保存先も通知の方法も知らない
export function checkReject(
  report: ExpenseReport,
  by: Actor,
  reason: string,
): Result<ExpenseReport, RejectError> {
  if (by.role !== 'manager') return err('not_manager')
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === by.userId) return err('own_report')
  if (reason.trim() === '') return err('no_reason')
  return ok({ ...report, status: 'rejected', rejectReason: reason })
}
