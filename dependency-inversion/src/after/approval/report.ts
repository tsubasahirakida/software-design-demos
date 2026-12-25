export type Report = Readonly<{
  id: string
  applicantId: string
  status: 'submitted' | 'approved'
}>

export type Actor = Readonly<{ userId: string; role: 'employee' | 'manager' }>
export type ApprovalError =
  'not_found' | 'not_manager' | 'not_submitted' | 'own_report'
