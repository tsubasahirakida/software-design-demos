export type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'
export type Role = 'employee' | 'manager' | 'accounting'
export type Actor = { userId: string; role: Role }

export type ExpenseItem = {
  date: string
  category: 'transport' | 'lodging' | 'meeting' | 'other'
  amount: number
  memo: string
}

// 全部のフィールドが、どこからでも読み書きできる
export type ExpenseReport = {
  id: string
  applicantId: string
  status: Status
  items: ExpenseItem[]
}
