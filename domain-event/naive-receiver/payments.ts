// 悪い例：同じ出来事が2回届くと、支払いを2つ作る受け手
import type { PublishedReportApproved } from '../src/published.js'

export function createNaivePayments() {
  const payments: { reportId: string; amountYen: number }[] = []
  return {
    onReportApproved(event: PublishedReportApproved) {
      payments.push({ reportId: event.reportId, amountYen: event.amountYen })
    },
    list: () => [...payments],
  }
}
