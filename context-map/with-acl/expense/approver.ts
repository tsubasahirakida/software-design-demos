// 経費申請のコンテキストの言葉。部署も役職も出てこない
export type Approver = {
  employeeId: string
  supervisesApplicant: boolean
}

export type ApproverDirectory = {
  find(approverId: string, applicantId: string): Approver
}
