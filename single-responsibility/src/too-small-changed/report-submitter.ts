import { ok, type Result } from '../result.js'
import type { ExpenseReport } from './report.js'
import { ReportStatusChanger } from './report-status-changer.js'
import { ReportValidator, type SubmitError } from './report-validator.js'

export class ReportSubmitter {
  readonly #validator = new ReportValidator()
  readonly #changer = new ReportStatusChanger()

  submit(
    report: ExpenseReport,
    purpose: string,
  ): Result<ExpenseReport, SubmitError> {
    const valid = this.#validator.validate(report, purpose)
    if (!valid.ok) return valid
    return ok(this.#changer.toSubmitted(report, purpose))
  }
}
