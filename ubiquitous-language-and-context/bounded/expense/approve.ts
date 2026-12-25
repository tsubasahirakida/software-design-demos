import { err, ok, type Result } from '../../shared/result.js'
import type { Approver } from './applicant.js'

export type Report = {
  id: string
  applicantId: string
  status: 'submitted' | 'approved'
  total: number
}

export type ApprovalFailure =
  'approve_not_manager' | 'approve_not_submitted' | 'approve_own_report'

export function approve(
  report: Report,
  approver: Approver,
): Result<Report, ApprovalFailure> {
  if (!approver.supervisesApplicant) return err('approve_not_manager')
  if (report.status !== 'submitted') return err('approve_not_submitted')
  if (approver.employeeId === report.applicantId) {
    return err('approve_own_report')
  }
  return ok({ ...report, status: 'approved' })
}
