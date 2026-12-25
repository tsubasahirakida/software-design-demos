import { approveReport, type Report } from '../../shared.js'
import { NotificationClient } from './notification-client.js'

// 引数を見ても、通知に依存していることが分からない
export function approve(report: Report, by: string): void {
  const result = approveReport(report, by)
  if (!result.ok) return
  NotificationClient.getInstance().send(
    report.applicantId,
    `申請 ${report.id} が承認されました`,
  )
}
