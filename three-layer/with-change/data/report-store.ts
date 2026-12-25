export type Status =
  | 'draft'
  | 'submitted'
  | 'awaiting_accounting'
  | 'approved'
  | 'rejected'
  | 'paid'
export type Category = 'transport' | 'lodging' | 'meeting' | 'other'

export type ExpenseItem = {
  date: string
  category: Category
  amount: number
  memo: string
}

export type ExpenseReport = {
  id: string
  applicantId: string
  status: Status
  items: ExpenseItem[]
}

// 保存の仕方を知っているのは、この層だけ
export function createReportStore() {
  const reports = new Map<string, ExpenseReport>()

  return {
    nextId: (): string => String(reports.size + 1),
    // 写しを返し、写しを保存する。save を呼び忘れると変更が残らないので、
    // DB に替えても同じ書き方で動く
    findById: (id: string): ExpenseReport | undefined =>
      structuredClone(reports.get(id)),
    findAll: (): ExpenseReport[] => structuredClone([...reports.values()]),
    save: (report: ExpenseReport): void => {
      reports.set(report.id, structuredClone(report))
    },
  }
}

export type ReportStore = ReturnType<typeof createReportStore>
