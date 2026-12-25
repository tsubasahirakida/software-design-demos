// 公表された言語：経費申請が、ほかのコンテキストに向けて約束する形
export type ReportApproved = {
  type: 'expense.report_approved'
  version: 1
  reportId: string
  applicantId: string
  amountYen: number
}
