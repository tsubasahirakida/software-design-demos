// 提出と承認のルール（承認の規程を決める人たちが決める）
import { err, ok, type Result } from '../result.js'
import { totalOf, type ExpenseReport } from './report.js'

export type SubmitError = 'not_draft' | 'no_items' | 'no_purpose'

export function submit(
  report: ExpenseReport,
  purpose: string,
): Result<ExpenseReport, SubmitError> {
  if (report.status !== 'draft') return err('not_draft')
  if (report.items.length === 0) return err('no_items')
  if (purpose.trim() === '') return err('no_purpose')
  return ok({ ...report, status: 'submitted', purpose })
}

export function needsAccounting(report: ExpenseReport): boolean {
  return totalOf(report) >= 100_000
}
