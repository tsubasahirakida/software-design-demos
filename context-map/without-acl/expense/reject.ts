import { err, ok, type Result } from '../../shared/result.js'
import type { Organization } from '../organization/index.js'
import type { Report } from './report.js'

export type RejectFailure =
  'reject_not_manager' | 'reject_not_submitted' | 'reject_own_report'

export function reject(
  report: Report,
  actorId: string,
  organization: Organization,
): Result<Report, RejectFailure> {
  const applicant = organization.findEmployee(report.applicantId)
  const actor = organization.findEmployee(actorId)
  const supervises =
    applicant !== undefined &&
    actor !== undefined &&
    actor.departmentId === applicant.departmentId &&
    actor.rank >= 3
  if (!supervises) return err('reject_not_manager')
  if (report.status !== 'submitted') return err('reject_not_submitted')
  if (actorId === report.applicantId) return err('reject_own_report')
  return ok({ ...report, status: 'rejected' })
}
