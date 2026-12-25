export type Item = { amount: number }

export type ExpenseReport = {
  id: string
  applicantId: string
  status: 'draft' | 'submitted'
  items: readonly Item[]
  purpose?: string
}

// 明細の金額を足した値。どの部署の都合でもない事実だけを置く
export function totalOf(report: ExpenseReport): number {
  return report.items.reduce((sum, item) => sum + item.amount, 0)
}
