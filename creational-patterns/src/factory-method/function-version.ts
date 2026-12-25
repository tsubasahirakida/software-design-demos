// 同じことを、作る関数を引数で渡して書いた版
import type { Result } from '../result.js'
import {
  approveReport,
  type ApprovalError,
  type Notifier,
  type Report,
} from '../shared.js'

export function approve(
  createNotifier: () => Notifier,
  report: Report,
  by: string,
): Result<Report, ApprovalError> {
  const result = approveReport(report, by)
  if (result.ok) {
    createNotifier().send(
      report.applicantId,
      `申請 ${report.id} が承認されました`,
    )
  }
  return result
}
