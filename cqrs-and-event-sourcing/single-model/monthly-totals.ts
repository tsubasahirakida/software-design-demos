// 読む側を分けない版：全部の申請を集約として組み立て、メモリで集計する
import type { MonthlyTotal } from '../src/application/report-queries.js'
import type { ReportRepository } from '../src/domain/services/ports.js'

export async function monthlyTotals(
  reports: ReportRepository,
): Promise<MonthlyTotal[]> {
  const totals = new Map<string, MonthlyTotal>()
  for (const report of await reports.findAll()) {
    if (report.status !== 'approved' && report.status !== 'paid') continue
    for (const item of report.items) {
      const { date, category, amount } = item.toData()
      const month = date.slice(0, 7)
      const applicantId = report.applicantId
      const key = `${month} ${applicantId} ${category}`
      const row = totals.get(key) ?? { month, applicantId, category, total: 0 }
      totals.set(key, { ...row, total: row.total + amount })
    }
  }
  // SQL の版と同じ並びにする
  return [...totals.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, row]) => row)
}
