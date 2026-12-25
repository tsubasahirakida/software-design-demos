// 業務の側。SDK の名前はどこにも出てこない
import type { Notifier } from '../notifier.js'

export function notifyApproved(
  report: { id: string; applicantId: string },
  notifier: Notifier,
): void {
  notifier.send(report.applicantId, `申請 ${report.id} が承認されました`)
}
