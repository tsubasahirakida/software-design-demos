export type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'

export type ExpenseItem = {
  date: string
  category: 'transport' | 'lodging' | 'meeting' | 'other'
  amount: number // 税抜き
  taxRate: 8 | 10
  memo: string
}

export type ExpenseReport = {
  id: string
  applicantId: string
  status: Status
  items: ExpenseItem[]
}

// 合計の出し方を知っているのは、このファイルだけ
export function totalOf(report: ExpenseReport): number {
  return report.items.reduce(
    (sum, item) =>
      sum + item.amount + Math.floor((item.amount * item.taxRate) / 100),
    0,
  )
}

export function canApprove(report: ExpenseReport, approverId: string): boolean {
  return report.status === 'submitted' && report.applicantId !== approverId
}
