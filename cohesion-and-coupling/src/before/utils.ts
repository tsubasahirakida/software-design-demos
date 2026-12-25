import type { ExpenseReport } from './report.js'

// 変わる理由の違うものが、「便利な関数」という理由だけで並んでいる
export function formatYen(amount: number): string {
  return `${amount.toLocaleString('ja-JP')}円`
}

export function canApprove(report: ExpenseReport, approverId: string): boolean {
  return report.status === 'submitted' && report.applicantId !== approverId
}

export function approvedMessage(report: ExpenseReport, total: number): string {
  return `${report.applicantId} さんへ: 申請 ${report.id}（${formatYen(total)}）が承認されました`
}
