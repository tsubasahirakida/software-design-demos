import type { ExpenseReport } from './model.js'

export type Send = (to: string, message: string) => void

export function requestApproval(report: ExpenseReport, send: Send): void {
  // 宛先の調べ方は、申請に頼む
  send(report.approverContact(), `申請 ${report.id} の承認をお願いします`)
}
