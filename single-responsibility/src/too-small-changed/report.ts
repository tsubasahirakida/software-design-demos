export type Item = { amount: number }

export type ExpenseReport = {
  id: string
  applicantId: string
  status: 'draft' | 'submitted'
  items: readonly Item[]
  purpose?: string
}
