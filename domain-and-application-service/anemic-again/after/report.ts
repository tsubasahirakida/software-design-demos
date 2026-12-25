// 悪い例：集約をただのデータにした版（経理の承認を入れた後）
export type Status =
  | 'draft'
  | 'submitted'
  | 'awaiting_accounting'
  | 'approved'
  | 'rejected'
  | 'paid'

export type Actor = {
  userId: string
  role: 'applicant' | 'manager' | 'accounting'
}

export type Report = {
  applicantId: string
  status: Status
  amounts: number[]
  approvals: string[]
}
