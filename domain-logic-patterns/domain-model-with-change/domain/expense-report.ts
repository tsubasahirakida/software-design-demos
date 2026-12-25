import { err, ok, type Result } from './result.js'

export type Category = 'transport' | 'lodging' | 'meeting' | 'other'

export type ExpenseItem = {
  date: string
  category: Category
  amount: number
  memo: string
}

export type Actor = {
  userId: string
  role: 'applicant' | 'manager' | 'accounting'
}

export type ReportState =
  | { status: 'draft' }
  | { status: 'submitted' }
  | { status: 'awaiting_accounting' }
  | { status: 'approved' }
  | { status: 'rejected'; reason: string }
  | { status: 'paid' }

export type Status = ReportState['status']

export type ReportSnapshot = {
  id: string
  applicantId: string
  state: ReportState
  items: ExpenseItem[]
}

export type Failure =
  | 'not_found'
  | 'not_applicant'
  | 'items_only_draft'
  | 'invalid_item'
  | 'submit_only_draft'
  | 'no_items'
  | 'approve_wrong_role'
  | 'approve_not_pending'
  | 'approve_own_report'
  | 'reject_wrong_role'
  | 'reject_not_pending'
  | 'reject_own_report'
  | 'reason_required'
  | 'reopen_only_rejected'
  | 'pay_not_accounting'
  | 'pay_only_approved'

export type ReportChange = {
  status: Status
  notice?: { to: string; message: string }
}

const ACCOUNTING_APPROVAL_THRESHOLD = 100_000

function assignedReviewer(state: ReportState): Actor['role'] | undefined {
  switch (state.status) {
    case 'submitted':
      return 'manager'
    case 'awaiting_accounting':
      return 'accounting'
    case 'draft':
    case 'approved':
    case 'rejected':
    case 'paid':
      return undefined
    default: {
      const unhandled: never = state
      return unhandled
    }
  }
}

export class ExpenseReport {
  readonly #data: ReportSnapshot

  private constructor(data: ReportSnapshot) {
    this.#data = structuredClone(data)
  }

  static create(id: string, applicantId: string): ExpenseReport {
    return new ExpenseReport({
      id,
      applicantId,
      state: { status: 'draft' },
      items: [],
    })
  }

  // 信頼できる保存データから復元する。提出などの操作は再実行しない
  static reconstruct(snapshot: ReportSnapshot): ExpenseReport {
    return new ExpenseReport(snapshot)
  }

  snapshot(): ReportSnapshot {
    return structuredClone(this.#data)
  }

  get id(): string {
    return this.#data.id
  }

  get applicantId(): string {
    return this.#data.applicantId
  }

  get status(): Status {
    return this.#data.state.status
  }

  get total(): number {
    return this.#data.items.reduce((sum, item) => sum + item.amount, 0)
  }

  addItem(
    actor: Actor,
    item: ExpenseItem | undefined,
  ): Result<{ count: number }, Failure> {
    if (actor.userId !== this.applicantId) return err('not_applicant')
    if (this.status !== 'draft') return err('items_only_draft')
    if (!item || !Number.isInteger(item.amount) || item.amount < 1)
      return err('invalid_item')
    this.#data.items.push({ ...item })
    return ok({ count: this.#data.items.length })
  }

  submit(actor: Actor): Result<ReportChange, Failure> {
    if (actor.userId !== this.applicantId) return err('not_applicant')
    if (this.status !== 'draft') return err('submit_only_draft')
    if (this.#data.items.length === 0) return err('no_items')
    this.#data.state = { status: 'submitted' }
    return ok({
      status: this.status,
      notice: { to: '上長', message: `申請 ${this.id} が提出されました` },
    })
  }

  approve(actor: Actor): Result<ReportChange, Failure> {
    const reviewer = assignedReviewer(this.#data.state)
    if (!reviewer) return err('approve_not_pending')
    if (actor.role !== reviewer) return err('approve_wrong_role')
    if (actor.userId === this.applicantId) return err('approve_own_report')
    if (
      this.status === 'submitted' &&
      this.total >= ACCOUNTING_APPROVAL_THRESHOLD
    ) {
      this.#data.state = { status: 'awaiting_accounting' }
      return ok({
        status: this.status,
        notice: { to: '経理', message: `申請 ${this.id} の承認をお願いします` },
      })
    }
    this.#data.state = { status: 'approved' }
    return ok({
      status: this.status,
      notice: {
        to: `${this.applicantId} さん`,
        message: `申請 ${this.id} が承認されました`,
      },
    })
  }

  reject(actor: Actor, reason: string): Result<ReportChange, Failure> {
    const reviewer = assignedReviewer(this.#data.state)
    if (!reviewer) return err('reject_not_pending')
    if (actor.role !== reviewer) return err('reject_wrong_role')
    if (actor.userId === this.applicantId) return err('reject_own_report')
    if (reason === '') return err('reason_required')
    this.#data.state = { status: 'rejected', reason }
    return ok({
      status: this.status,
      notice: {
        to: `${this.applicantId} さん`,
        message: `申請 ${this.id} が差し戻されました（${reason}）`,
      },
    })
  }

  reopen(actor: Actor): Result<ReportChange, Failure> {
    if (actor.userId !== this.applicantId) return err('not_applicant')
    if (this.status !== 'rejected') return err('reopen_only_rejected')
    this.#data.state = { status: 'draft' }
    return ok({ status: this.status })
  }

  pay(actor: Actor): Result<ReportChange, Failure> {
    if (actor.role !== 'accounting') return err('pay_not_accounting')
    if (this.status !== 'approved') return err('pay_only_approved')
    this.#data.state = { status: 'paid' }
    return ok({
      status: this.status,
      notice: {
        to: `${this.applicantId} さん`,
        message: `申請 ${this.id} が支払われました`,
      },
    })
  }
}
