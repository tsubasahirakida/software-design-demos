import { err, ok, type Result } from '../result.js'
import type { ExpenseReport } from './report.js'

export type SubmitError = 'not_draft' | 'no_items'

export class ReportValidator {
  validate(report: ExpenseReport): Result<void, SubmitError> {
    if (report.status !== 'draft') return err('not_draft')
    if (report.items.length === 0) return err('no_items')
    return ok(undefined)
  }
}
