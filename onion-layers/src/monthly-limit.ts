// 仮の業務ルール。第24章で作るアプリの仕様には含めない。
type SubmittedAmount = { month: string; applicantId: string; total: number }

export function fitsMonthlyLimit(
  applicantId: string,
  month: string,
  existing: readonly SubmittedAmount[],
  candidateTotal: number,
): boolean {
  const existingTotal = existing
    .filter(
      (report) => report.month === month && report.applicantId === applicantId,
    )
    .reduce((sum, report) => sum + report.total, 0)
  return existingTotal + candidateTotal <= 500_000
}
