import { err, ok, type Result } from '../../shared/result.js'
import type { Approver } from './approver.js'
import type { Report } from './report.js'

export type RejectFailure =
  'reject_not_manager' | 'reject_not_submitted' | 'reject_own_report'

export function reject(
  report: Report,
  approver: Approver,
): Result<Report, RejectFailure> {
  if (!approver.supervisesApplicant) return err('reject_not_manager')
  if (report.status !== 'submitted') return err('reject_not_submitted')
  if (approver.employeeId === report.applicantId) {
    return err('reject_own_report')
  }
  return ok({ ...report, status: 'rejected' })
}
