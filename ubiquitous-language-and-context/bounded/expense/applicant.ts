// 経費申請のコンテキストで、人を表す型
export type Applicant = {
  employeeId: string // 他のコンテキストと同じ人を指す ID
  name: string
}

export type Approver = {
  employeeId: string
  supervisesApplicant: boolean // この申請者の上長かどうかだけを持つ
}
