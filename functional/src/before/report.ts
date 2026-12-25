export type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'
export type Role = 'employee' | 'manager' | 'accounting'
export type Actor = { userId: string; role: Role }

export type ExpenseReport = {
  id: string
  applicantId: string
  status: Status
  total: number
  approvedAt?: string
}
