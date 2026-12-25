import type { ApprovalRoute } from './approval-route.js'
import type { DomainEvent } from './events.js'
import { ExpenseItem, type ExpenseItemData } from './expense-item.js'
import type { EmployeeId, ReportId } from './ids.js'
import { Money } from './money.js'
import { err, ok, type Result } from './result.js'

export type Actor = {
  userId: EmployeeId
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

// 承認の記録。値の一覧として集約の中に持つ
export type Approval = {
  readonly approverId: EmployeeId
  readonly role: Actor['role']
}

export type ReportSnapshot = {
  id: ReportId
  applicantId: EmployeeId
  state: ReportState
  items: ExpenseItemData[]
  approvals: Approval[]
  version: number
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
  | 'approve_not_supervisor'
  | 'reject_wrong_role'
  | 'reject_not_pending'
  | 'reject_own_report'
  | 'reject_not_supervisor'
  | 'reason_required'
  | 'reopen_only_rejected'
  | 'pay_only_approved'
  | 'revoke_only_approved'

export type ReportChange = { status: Status }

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

// 申請は集約ルート。明細と承認の記録は、このクラスを通してだけ変わる
export class ExpenseReport {
  readonly #id: ReportId
  readonly #applicantId: EmployeeId
  #state: ReportState
  readonly #items: ExpenseItem[]
  #approvals: Approval[]
  // 読み込んだ時点の版。保存のときにリポジトリが比べる
  readonly #version: number
  // 起きた出来事。ためるだけで、ここからは配らない
  #events: DomainEvent[] = []

  private constructor(
    id: ReportId,
    applicantId: EmployeeId,
    state: ReportState,
    items: ExpenseItem[],
    approvals: Approval[],
    version: number,
  ) {
    this.#id = id
    this.#applicantId = applicantId
    this.#state = state
    this.#items = items
    this.#approvals = approvals
    this.#version = version
  }

  static create(id: ReportId, applicantId: EmployeeId): ExpenseReport {
    const draft: ReportState = { status: 'draft' }
    return new ExpenseReport(id, applicantId, draft, [], [], 0)
  }

  // 保存データから復元する。提出などの操作は再実行しない
  static reconstruct(snapshot: ReportSnapshot): ExpenseReport {
    const items = snapshot.items.map((data) => {
      const item = ExpenseItem.create(data)
      if (!item.ok)
        throw new Error(`保存データの明細が不正です: ${snapshot.id}`)
      return item.value
    })
    return new ExpenseReport(
      snapshot.id,
      snapshot.applicantId,
      structuredClone(snapshot.state),
      items,
      structuredClone(snapshot.approvals),
      snapshot.version,
    )
  }

  snapshot(): ReportSnapshot {
    return {
      id: this.#id,
      applicantId: this.#applicantId,
      state: structuredClone(this.#state),
      items: this.#items.map((item) => item.toData()),
      approvals: structuredClone(this.#approvals),
      version: this.#version,
    }
  }

  // ためた出来事を渡して、空にする
  pullEvents(): DomainEvent[] {
    const events = this.#events
    this.#events = []
    return events
  }

  get id(): ReportId {
    return this.#id
  }

  get applicantId(): EmployeeId {
    return this.#applicantId
  }

  get status(): Status {
    return this.#state.status
  }

  // 配列の写しを返す。外で足しても、集約は変わらない
  get items(): readonly ExpenseItem[] {
    return [...this.#items]
  }

  get approvals(): readonly Approval[] {
    return structuredClone(this.#approvals)
  }

  get total(): Money {
    return this.#items.reduce((sum, item) => sum.add(item.amount), Money.zero)
  }

  equals(other: ExpenseReport): boolean {
    return this.#id === other.#id
  }

  addItem(
    actor: Actor,
    item: ExpenseItem | undefined,
  ): Result<{ count: number }, Failure> {
    if (actor.userId !== this.applicantId) return err('not_applicant')
    if (this.status !== 'draft') return err('items_only_draft')
    if (!item) return err('invalid_item')
    this.#items.push(item)
    return ok({ count: this.#items.length })
  }

  submit(actor: Actor, at: string): Result<ReportChange, Failure> {
    if (actor.userId !== this.applicantId) return err('not_applicant')
    if (this.status !== 'draft') return err('submit_only_draft')
    if (this.#items.length === 0) return err('no_items')
    this.#state = { status: 'submitted' }
    this.#events.push(this.#happened('ReportSubmitted', at))
    return ok({ status: this.status })
  }

  approve(
    actor: Actor,
    route: ApprovalRoute,
    at: string,
  ): Result<ReportChange, Failure> {
    const reviewer = assignedReviewer(this.#state)
    if (!reviewer) return err('approve_not_pending')
    if (actor.role !== reviewer) return err('approve_wrong_role')
    if (actor.userId === this.applicantId) return err('approve_own_report')
    if (reviewer === 'manager' && actor.userId !== route.supervisorId)
      return err('approve_not_supervisor')
    this.#record(actor)
    if (this.status === 'submitted' && route.needsAccounting) {
      this.#state = { status: 'awaiting_accounting' }
      this.#events.push(this.#happened('ReportForwardedToAccounting', at))
      return ok({ status: this.status })
    }
    this.#state = { status: 'approved' }
    this.#events.push(this.#happened('ReportApproved', at))
    return ok({ status: this.status })
  }

  reject(
    actor: Actor,
    reason: string,
    route: ApprovalRoute,
    at: string,
  ): Result<ReportChange, Failure> {
    const reviewer = assignedReviewer(this.#state)
    if (!reviewer) return err('reject_not_pending')
    if (actor.role !== reviewer) return err('reject_wrong_role')
    if (actor.userId === this.applicantId) return err('reject_own_report')
    if (reviewer === 'manager' && actor.userId !== route.supervisorId)
      return err('reject_not_supervisor')
    if (reason === '') return err('reason_required')
    this.#state = { status: 'rejected', reason }
    this.#approvals = [] // 出し直すと、承認は最初からになる
    const rejected = { ...this.#happened('ReportRejected', at), reason }
    this.#events.push(Object.freeze(rejected))
    return ok({ status: this.status })
  }

  reopen(actor: Actor): Result<ReportChange, Failure> {
    if (actor.userId !== this.applicantId) return err('not_applicant')
    if (this.status !== 'rejected') return err('reopen_only_rejected')
    this.#state = { status: 'draft' }
    return ok({ status: this.status })
  }

  // 支払いのコンテキストから結果を受け取る。同じ知らせが2回来ても困らない
  markAsPaid(at: string): Result<ReportChange, Failure> {
    if (this.status === 'paid') return ok({ status: this.status })
    if (this.status !== 'approved') return err('pay_only_approved')
    this.#state = { status: 'paid' }
    this.#events.push(this.#happened('ReportPaid', at))
    return ok({ status: this.status })
  }

  // Saga の補償。承認したが支払えなかったときに、差し戻しにする
  revokeApproval(reason: string, at: string): Result<ReportChange, Failure> {
    if (this.status !== 'approved') return err('revoke_only_approved')
    if (reason === '') return err('reason_required')
    this.#state = { status: 'rejected', reason }
    this.#approvals = [] // 差し戻しと同じく、出し直すと承認は最初から
    const revoked = { ...this.#happened('ReportApprovalRevoked', at), reason }
    this.#events.push(Object.freeze(revoked))
    return ok({ status: this.status })
  }

  #record(actor: Actor): void {
    this.#approvals.push({ approverId: actor.userId, role: actor.role })
  }

  #happened<Type extends DomainEvent['type']>(type: Type, at: string) {
    return Object.freeze({
      type,
      eventId: `${this.#id}/${this.#version}/${type}`,
      occurredAt: at,
      reportId: this.#id,
      applicantId: this.#applicantId,
      amountYen: this.total.yen,
    })
  }
}
