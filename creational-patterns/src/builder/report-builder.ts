// テストデータを組み立てる Builder
import {
  ExpenseItem,
  type ItemInput,
} from '../factory-function/expense-item.js'

export type ExpenseReport = {
  id: string
  applicantId: string
  status: 'draft' | 'submitted'
  items: ExpenseItem[]
}

const defaultItem: ItemInput = {
  date: '2026-12-01',
  category: 'other',
  amount: 1000,
  memo: '',
}

class ReportBuilder {
  #applicantId = 'sato'
  #status: ExpenseReport['status'] = 'draft'
  #items: ExpenseItem[] = []

  by(applicantId: string): this {
    this.#applicantId = applicantId
    return this
  }

  // 書きたい項目だけを指定し、残りは既定値にする
  withItem(overrides: Partial<ItemInput> = {}): this {
    const item = ExpenseItem.create({ ...defaultItem, ...overrides })
    // テストの書き間違いはプログラムの誤りなので、例外にする
    if (!item.ok) throw new Error(`明細が不正です: ${item.error}`)
    this.#items.push(item.value)
    return this
  }

  // 組み立ての順番に制約がある：明細がないと提出済みにできない
  submitted(): this {
    if (this.#items.length === 0) {
      throw new Error('withItem のあとに submitted を呼んでください')
    }
    this.#status = 'submitted'
    return this
  }

  build(): ExpenseReport {
    return {
      id: '1',
      applicantId: this.#applicantId,
      status: this.#status,
      items: [...this.#items],
    }
  }
}

export const aReport = () => new ReportBuilder()
