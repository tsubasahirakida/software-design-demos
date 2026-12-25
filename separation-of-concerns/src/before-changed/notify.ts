import type { ExpenseReport } from './model.js'

export type Send = (to: string, message: string) => void

export function requestApproval(report: ExpenseReport, send: Send): void {
  // 申請 → 申請者 → 部署 → 上長 → メールアドレスとたどる
  send(
    report.applicant.department.manager.email,
    `申請 ${report.id} の承認をお願いします`,
  )
}
