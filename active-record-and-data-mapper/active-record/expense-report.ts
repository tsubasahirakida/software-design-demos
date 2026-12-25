import type { DatabaseSync } from 'node:sqlite'
import type { Actor, ExpenseItem } from '../data-mapper/expense-report.js'
import { inTransaction, readItems, replaceItems } from '../shared/database.js'

type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'

export class ExpenseReport {
  readonly #db: DatabaseSync
  readonly #id: string
  readonly #applicantId: string
  readonly #items: ExpenseItem[]
  #status: Status
  #reason: string | null

  private constructor(
    db: DatabaseSync,
    id: string,
    applicantId: string,
    items: ExpenseItem[],
    status: Status,
    reason: string | null,
  ) {
    this.#db = db
    this.#id = id
    this.#applicantId = applicantId
    this.#items = items
    this.#status = status
    this.#reason = reason
  }

  static create(
    db: DatabaseSync,
    id: string,
    applicantId: string,
  ): ExpenseReport {
    return new ExpenseReport(db, id, applicantId, [], 'draft', null)
  }

  static find(db: DatabaseSync, id: string): ExpenseReport | undefined {
    const row = db
      .prepare(
        'SELECT applicant_id, status, rejection_reason FROM reports WHERE id = ?',
      )
      .get(id)
    if (!row) return undefined

    const { applicant_id: applicantId, status, rejection_reason: reason } = row
    if (
      typeof applicantId !== 'string' ||
      (status !== 'draft' &&
        status !== 'submitted' &&
        status !== 'approved' &&
        status !== 'rejected' &&
        status !== 'paid') ||
      (reason !== null && typeof reason !== 'string')
    ) {
      throw new Error(`申請 ${id} を復元できません`)
    }
    return new ExpenseReport(
      db,
      id,
      applicantId,
      readItems(db, id),
      status,
      reason,
    )
  }

  get status(): Status {
    return this.#status
  }

  get rejectionReason(): string | null {
    return this.#reason
  }

  addItem(actor: Actor, item: ExpenseItem): void {
    if (actor.userId !== this.#applicantId)
      throw new Error('自分の申請ではありません')
    if (this.status !== 'draft')
      throw new Error('明細を変えられるのは下書きだけです')
    if (!Number.isInteger(item.amount) || item.amount < 1)
      throw new Error('金額は1円以上の整数です')
    this.#items.push({ ...item })
  }

  submit(actor: Actor): void {
    if (actor.userId !== this.#applicantId)
      throw new Error('自分の申請ではありません')
    if (this.status !== 'draft') throw new Error('提出できるのは下書きだけです')
    if (this.#items.length === 0)
      throw new Error('明細がない申請は提出できません')
    this.#status = 'submitted'
  }

  approve(actor: Actor): void {
    if (actor.role !== 'manager') throw new Error('承認できるのは上長だけです')
    if (this.status !== 'submitted')
      throw new Error('承認できるのは提出済みだけです')
    if (actor.userId === this.#applicantId)
      throw new Error('自分の申請は承認できません')
    this.#status = 'approved'
  }

  reject(actor: Actor, reason: string): void {
    if (actor.role !== 'manager')
      throw new Error('差し戻しできるのは上長だけです')
    if (this.status !== 'submitted')
      throw new Error('差し戻しできるのは提出済みだけです')
    if (actor.userId === this.#applicantId)
      throw new Error('自分の申請は差し戻しできません')
    if (reason === '') throw new Error('差し戻しの理由が必要です')
    this.#status = 'rejected'
    this.#reason = reason
  }

  save(): void {
    inTransaction(this.#db, () => {
      this.#db
        .prepare(
          `
        INSERT INTO reports (id, applicant_id, status, rejection_reason) VALUES (?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET
          status = excluded.status, rejection_reason = excluded.rejection_reason
      `,
        )
        .run(this.#id, this.#applicantId, this.#status, this.#reason)
      replaceItems(this.#db, this.#id, this.#items)
    })
  }
}
