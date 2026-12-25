// 提出したときに申請者へ送る文面
export function submittedMessage(reportId: string, total: number): string {
  const base = `申請 ${reportId} が提出されました`
  return total >= 150_000
    ? `${base}。15万円以上のため、経理の承認も必要です`
    : base
}
