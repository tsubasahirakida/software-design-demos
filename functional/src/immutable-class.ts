import type { ApprovalError } from './after/decide-approval.js'
import type { Actor } from './after/report.js'
import { err, ok, type Result } from './result.js'

// カプセル化と不変を両方満たす形。自分を書き換えず、新しい値を返す
export class ExpenseReport {
  readonly #applicantId: string
  readonly #status: 'submitted' | 'approved'

  private constructor(applicantId: string, status: 'submitted' | 'approved') {
    this.#applicantId = applicantId
    this.#status = status
  }

  static submitted(applicantId: string): ExpenseReport {
    return new ExpenseReport(applicantId, 'submitted')
  }

  get status(): 'submitted' | 'approved' {
    return this.#status
  }

  approve(by: Actor): Result<ExpenseReport, ApprovalError> {
    if (by.role !== 'manager') return err('not_manager')
    if (this.#status !== 'submitted') return err('not_submitted')
    if (this.#applicantId === by.userId) return err('own_report')
    return ok(new ExpenseReport(this.#applicantId, 'approved'))
  }
}
