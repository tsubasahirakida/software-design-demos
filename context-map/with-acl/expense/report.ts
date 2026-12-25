export type Report = {
  id: string
  applicantId: string
  status: 'submitted' | 'approved' | 'rejected'
  total: number
}
