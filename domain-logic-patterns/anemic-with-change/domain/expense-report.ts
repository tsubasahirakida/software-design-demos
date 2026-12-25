export type Status =
  | 'draft'
  | 'submitted'
  | 'awaiting_accounting'
  | 'approved'
  | 'rejected'
  | 'paid'
export type Category = 'transport' | 'lodging' | 'meeting' | 'other'

export type ExpenseItem = {
  date: string
  category: Category
  amount: number
  memo: string
}

export type ReportSnapshot = {
  id: string
  applicantId: string
  status: Status
  items: ExpenseItem[]
}

// アクセサでデータを包み、ルールの判断はサービスに任せる版
export class ExpenseReport {
  readonly #data: ReportSnapshot

  constructor(data: ReportSnapshot) {
    this.#data = data
  }

  get id(): string {
    return this.#data.id
  }
  get applicantId(): string {
    return this.#data.applicantId
  }
  get items(): ExpenseItem[] {
    return this.#data.items
  }
  get status(): Status {
    return this.#data.status
  }
  set status(status: Status) {
    this.#data.status = status
  }

  snapshot(): ReportSnapshot {
    return this.#data
  }
}
