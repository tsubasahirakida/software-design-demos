import { err, ok, type Result } from '../result.js'

export type Item = { amount: number }
export type SubmitError = 'not_draft' | 'no_items'

export class ExpenseReport {
  readonly id: string
  readonly applicantId: string
  readonly items: readonly Item[]
  readonly status: 'draft' | 'submitted'

  constructor(
    id: string,
    applicantId: string,
    items: readonly Item[],
    status: 'draft' | 'submitted' = 'draft',
  ) {
    this.id = id
    this.applicantId = applicantId
    this.items = items
    this.status = status
  }

  // CSV 用に千円単位へ丸めた。ほかの2つも、この値を使っている
  #total(): number {
    const sum = this.items.reduce((s, item) => s + item.amount, 0)
    return Math.round(sum / 1000) * 1000
  }

  // 提出と承認のルール（承認の規程を決める人たちが決める）
  submit(): Result<ExpenseReport, SubmitError> {
    if (this.status !== 'draft') return err('not_draft')
    if (this.items.length === 0) return err('no_items')
    const { id, applicantId, items } = this
    return ok(new ExpenseReport(id, applicantId, items, 'submitted'))
  }

  needsAccounting(): boolean {
    return this.#total() >= 100_000
  }

  // 月次集計の CSV の行（月次集計の担当が決める）
  toCsvRow(): string {
    const { id, applicantId, items } = this
    return [id, applicantId, items.length, this.#total()].join(',')
  }

  // 通知の文面（総務が決める）
  approvedMessage(): string {
    const total = this.#total().toLocaleString('ja-JP')
    return `申請 ${this.id}（${total}円）が承認されました`
  }
}
