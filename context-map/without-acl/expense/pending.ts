import type { Organization } from '../organization/index.js'
import type { Report } from './report.js'

// 自分が承認できる申請の一覧
export function pendingFor(
  reports: Report[],
  actorId: string,
  organization: Organization,
): Report[] {
  const actor = organization.findEmployee(actorId)
  if (actor === undefined || actor.rank < 3) return []
  return reports.filter((report) => {
    const applicant = organization.findEmployee(report.applicantId)
    return (
      report.status === 'submitted' &&
      report.applicantId !== actorId &&
      applicant?.departmentId === actor.departmentId
    )
  })
}
