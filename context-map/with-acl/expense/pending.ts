import type { ApproverDirectory } from './approver.js'
import type { Report } from './report.js'

// 自分が承認できる申請の一覧
export function pendingFor(
  reports: Report[],
  actorId: string,
  directory: ApproverDirectory,
): Report[] {
  return reports.filter(
    (report) =>
      report.status === 'submitted' &&
      report.applicantId !== actorId &&
      directory.find(actorId, report.applicantId).supervisesApplicant,
  )
}
