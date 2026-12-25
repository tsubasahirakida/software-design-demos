// 通知のコンテキストで、人を表す型
export type Recipient = {
  employeeId: string
  email: string
}

export function approvalMail(reportId: string, recipient: Recipient) {
  return { to: recipient.email, body: `申請 ${reportId} が承認されました` }
}
