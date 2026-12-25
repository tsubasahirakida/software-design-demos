import { err, ok, type Result } from '../shared/result.js'
import type { Employee } from './employee.js'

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
  applicant: Employee,
  approver: Employee,
): Result<Report, ApprovalFailure> {
  // 経費のルールの中に、組織の持ち方（部署と役職の番号）が出ている
  const supervises =
    approver.departmentId === applicant.departmentId && approver.rank >= 3
  if (!supervises) return err('approve_not_manager')
  if (report.status !== 'submitted') return err('approve_not_submitted')
  if (approver.id === report.applicantId) return err('approve_own_report')
  return ok({ ...report, status: 'approved' })
}
