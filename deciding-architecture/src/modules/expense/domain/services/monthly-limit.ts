import type { ExpenseReport, Status } from '../model/expense-report.js'
import { err, ok, type Result } from '../model/result.js'

// 仮の業務ルール。同じ申請者の、同じ月の日付の明細は、合計50万円まで
const LIMIT_YEN = 500_000

// 数えるのは、提出されて差し戻されていない申請
const COUNTED: readonly Status[] = [
  'submitted',
  'awaiting_accounting',
  'approved',
  'paid',
]

function totalsByMonth(reports: readonly ExpenseReport[]) {
  const totals = new Map<string, number>()
  for (const item of reports.flatMap((report) => report.items)) {
    const { date, amount } = item.toData()
    const month = date.slice(0, 7)
    totals.set(month, (totals.get(month) ?? 0) + amount)
  }
  return totals
}

// others は、同じ申請者のほかの申請。取り出すのは呼ぶ側
export function checkMonthlyLimit(
  candidate: ExpenseReport,
  others: readonly ExpenseReport[],
): Result<void, 'monthly_limit'> {
  const counted = others.filter(
    (other) => !other.equals(candidate) && COUNTED.includes(other.status),
  )
  const before = totalsByMonth(counted)
  for (const [month, yen] of totalsByMonth([candidate])) {
    if ((before.get(month) ?? 0) + yen > LIMIT_YEN) return err('monthly_limit')
  }
  return ok(undefined)
}
