// 通知の文面（総務が決める）
import { totalOf, type ExpenseReport } from './report.js'

export function approvedMessage(report: ExpenseReport): string {
  const total = totalOf(report).toLocaleString('ja-JP')
  return `申請 ${report.id}（${total}円）が承認されました`
}
