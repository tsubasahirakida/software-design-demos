import { err, ok, type Result } from '../result.js'
import type { ExpenseReport } from './report.js'

export type SubmitError = 'not_draft' | 'no_items' | 'no_purpose'

export class ReportValidator {
  validate(report: ExpenseReport, purpose: string): Result<void, SubmitError> {
    if (report.status !== 'draft') return err('not_draft')
    if (report.items.length === 0) return err('no_items')
    if (purpose.trim() === '') return err('no_purpose')
    return ok(undefined)
  }
}
