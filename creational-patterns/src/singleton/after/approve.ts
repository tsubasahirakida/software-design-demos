import { approveReport, type Notifier, type Report } from '../../shared.js'

// 使う通知の手段は、呼ぶ側が渡す
export function approve(report: Report, by: string, notifier: Notifier): void {
  const result = approveReport(report, by)
  if (!result.ok) return
  notifier.send(report.applicantId, `申請 ${report.id} が承認されました`)
}
