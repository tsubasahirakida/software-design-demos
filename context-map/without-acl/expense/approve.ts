import { err, ok, type Result } from '../../shared/result.js'
import type { Organization } from '../organization/index.js'
import type { Report } from './report.js'

export type ApprovalFailure =
  'approve_not_manager' | 'approve_not_submitted' | 'approve_own_report'

export function approve(
  report: Report,
  actorId: string,
  organization: Organization,
): Result<Report, ApprovalFailure> {
  const applicant = organization.findEmployee(report.applicantId)
  const actor = organization.findEmployee(actorId)
  // 組織の持ち方（部署と役職の番号）を、経費のルールが知っている
  const supervises =
    applicant !== undefined &&
    actor !== undefined &&
    actor.departmentId === applicant.departmentId &&
    actor.rank >= 3
  if (!supervises) return err('approve_not_manager')
  if (report.status !== 'submitted') return err('approve_not_submitted')
  if (actorId === report.applicantId) return err('approve_own_report')
  return ok({ ...report, status: 'approved' })
}
