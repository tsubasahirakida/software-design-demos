export type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'

export type ExpenseItem = {
  date: string
  category: 'transport' | 'lodging' | 'meeting' | 'other'
  amount: number
  memo: string
}

export type ExpenseReport = {
  id: string
  applicantId: string
  status: Status
  items: ExpenseItem[]
}
