export type Report = Readonly<{
  id: string
  applicantId: string
  status: 'submitted' | 'approved'
  total: number
  month: string
}>
