export type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'
export type Role = 'employee' | 'manager' | 'accounting'
export type Actor = Readonly<{ userId: string; role: Role }>

// どのフィールドにも再代入できない
export type ExpenseReport = Readonly<{
  id: string
  applicantId: string
  status: Status
  total: number
  approvedAt?: string
}>
