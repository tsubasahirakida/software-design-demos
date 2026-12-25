import { err, ok, type Result } from '../shared/result.js'

export type Approver = { employeeId: string; supervisesApplicant: boolean }

export type Status = 'submitted' | 'approved' | 'rejected'

// 起きたことは、過去形の名前にする
export type ReportRejected = {
  type: 'ReportRejected'
  reportId: string
  rejectedBy: string
  reason: string
}

export type ReviewFailure =
  | 'approve_not_manager'
  | 'approve_not_submitted'
  | 'approve_own_report'
  | 'reject_not_manager'
  | 'reject_not_submitted'
  | 'reject_own_report'
  | 'reason_required'

export class ExpenseReport {
  readonly id: string
  readonly applicantId: string
  #status: Status = 'submitted'

  constructor(id: string, applicantId: string) {
    this.id = id
    this.applicantId = applicantId
  }

  get status(): Status {
    return this.#status
  }

  approve(by: Approver): Result<Status, ReviewFailure> {
    if (!by.supervisesApplicant) return err('approve_not_manager')
    if (this.#status !== 'submitted') return err('approve_not_submitted')
    if (by.employeeId === this.applicantId) return err('approve_own_report')
    this.#status = 'approved'
    return ok(this.#status)
  }

  reject(by: Approver, reason: string): Result<ReportRejected, ReviewFailure> {
    if (!by.supervisesApplicant) return err('reject_not_manager')
    if (this.#status !== 'submitted') return err('reject_not_submitted')
    if (by.employeeId === this.applicantId) return err('reject_own_report')
    if (reason === '') return err('reason_required')
    this.#status = 'rejected'
    return ok({
      type: 'ReportRejected',
      reportId: this.id,
      rejectedBy: by.employeeId,
      reason,
    })
  }
}
