export type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'

export type ExpenseReport = {
  id: string
  applicantId: string
  status: Status
  rejectReason?: string
}

export type Actor = { userId: string; role: 'employee' | 'manager' }

export type RejectError =
  'not_manager' | 'not_submitted' | 'own_report' | 'no_reason'
