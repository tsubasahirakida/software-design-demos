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

  approve(
    approverId: string,
  ): Result<ExpenseReport, 'not_submitted' | 'own_report'> {
    if (this.#status !== 'submitted') return err('not_submitted')
    if (this.#applicantId === approverId) return err('own_report')
    return ok(new ExpenseReport(this.#applicantId, 'approved'))
  }
}
