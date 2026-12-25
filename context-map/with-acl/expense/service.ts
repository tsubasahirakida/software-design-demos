import type { NotificationService } from '../notification/index.js'
import { approve, type ApprovalFailure } from './approve.js'
import type { ApproverDirectory } from './approver.js'
import type { ReportApproved } from './published.js'
import type { Report } from './report.js'
import type { Result } from '../../shared/result.js'

export function createExpenseService(deps: {
  directory: ApproverDirectory
  notification: NotificationService
  publish: (event: ReportApproved) => void
}) {
  return {
    approve(report: Report, actorId: string): Result<Report, ApprovalFailure> {
      const approver = deps.directory.find(actorId, report.applicantId)
      const result = approve(report, approver)
      if (!result.ok) return result
      deps.notification.notify({
        recipientId: report.applicantId,
        message: `申請 ${report.id} が承認されました`,
      })
      deps.publish({
        type: 'expense.report_approved',
        version: 1,
        reportId: report.id,
        applicantId: report.applicantId,
        amountYen: report.total,
      })
      return result
    },
  }
}
