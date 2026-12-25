function sendMail(to: string, text: string): void {
  console.log(`[メール] ${to} さんへ: ${text}`)
}

export function notifyApproved(applicantId: string, reportId: string): void {
  sendMail(applicantId, `申請 ${reportId} が承認されました`)
}
