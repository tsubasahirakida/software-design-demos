export type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'
export type Role = 'employee' | 'manager' | 'accounting'
export type Actor = { userId: string; role: Role }

export type ExpenseItem = {
  date: string
  category: 'transport' | 'lodging' | 'meeting' | 'other'
  amount: number
  memo: string
}

export class ExpenseReport {
  readonly id: string
  readonly applicantId: string
  #status: Status = 'draft'
  #items: ExpenseItem[] = []

  // new を外から呼べないようにして、作り方を create だけにする
  private constructor(id: string, applicantId: string) {
    this.id = id
    this.applicantId = applicantId
  }

  static create(id: string, applicantId: string): ExpenseReport {
    return new ExpenseReport(id, applicantId)
  }

  get status(): Status {
    return this.#status
  }

  // コピーを返すので、呼び出し側が書き換えても中は変わらない
  get items(): ExpenseItem[] {
    return this.#items.map((item) => ({ ...item }))
  }

  get total(): number {
    return this.#items.reduce((sum, item) => sum + item.amount, 0)
  }

  addItem(by: Actor, item: ExpenseItem): void {
    this.#requireApplicant(by)
    if (this.#status !== 'draft') {
      throw new Error('明細を変えられるのは下書きだけです')
    }
    if (!Number.isInteger(item.amount) || item.amount < 1) {
      throw new Error('金額は1円以上の整数です')
    }
    this.#items.push({ ...item })
  }

  submit(by: Actor): void {
    this.#requireApplicant(by)
    if (this.#status !== 'draft') {
      throw new Error('提出できるのは下書きだけです')
    }
    if (this.#items.length === 0) {
      throw new Error('明細がない申請は提出できません')
    }
    this.#status = 'submitted'
  }

  // 承認できない理由を返す。承認できるなら undefined
  approvalBlocker(by: Actor): string | undefined {
    if (by.role !== 'manager') return '承認できるのは上長だけです'
    if (this.#status !== 'submitted') return '承認できるのは提出済みだけです'
    if (this.applicantId === by.userId) return '自分の申請は承認できません'
    return undefined
  }

  approve(by: Actor): void {
    const blocker = this.approvalBlocker(by)
    if (blocker) throw new Error(blocker)
    this.#status = 'approved'
  }

  reject(by: Actor, reason: string): void {
    if (by.role !== 'manager') {
      throw new Error('差し戻しできるのは上長だけです')
    }
    if (this.#status !== 'submitted') {
      throw new Error('差し戻しできるのは提出済みだけです')
    }
    if (this.applicantId === by.userId) {
      throw new Error('自分の申請は差し戻しできません')
    }
    if (reason === '') throw new Error('差し戻しの理由が必要です')
    this.#status = 'rejected'
  }

  reopen(by: Actor): void {
    this.#requireApplicant(by)
    if (this.#status !== 'rejected') {
      throw new Error('下書きに戻せるのは差し戻しだけです')
    }
    this.#status = 'draft'
  }

  pay(by: Actor): void {
    if (by.role !== 'accounting') throw new Error('支払えるのは経理だけです')
    if (this.#status !== 'approved') {
      throw new Error('支払えるのは承認済みだけです')
    }
    this.#status = 'paid'
  }

  #requireApplicant(by: Actor): void {
    if (this.applicantId !== by.userId) {
      throw new Error('自分の申請ではありません')
    }
  }
}
