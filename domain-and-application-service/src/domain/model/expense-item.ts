import { Money } from './money.js'
import { err, ok, type Result } from './result.js'

const CATEGORIES = ['transport', 'lodging', 'meeting', 'other'] as const

export type Category = (typeof CATEGORIES)[number]

export const isCategory = (value: string): value is Category =>
  (CATEGORIES as readonly string[]).includes(value)

// 明細1件の金額の上限。この本が仮に置いた値で、実際は業務の規程で決める
const MAX_ITEM_YEN = 10_000_000

// 外から受け取る値と、保存する値の形
export type ExpenseItemData = {
  date: string
  category: Category
  amount: number
  memo: string
}

// 明細は値オブジェクト。ID を持たず、直すときは丸ごと置き換える
export class ExpenseItem {
  readonly #date: string
  readonly #category: Category
  readonly #amount: Money
  readonly #memo: string

  private constructor(
    date: string,
    category: Category,
    amount: Money,
    memo: string,
  ) {
    this.#date = date
    this.#category = category
    this.#amount = amount
    this.#memo = memo
  }

  static create(data: ExpenseItemData): Result<ExpenseItem, 'invalid_item'> {
    const { date, category, memo } = data
    const amount = Money.of(data.amount)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return err('invalid_item')
    if (!isCategory(category) || !amount.ok) return err('invalid_item')
    if (amount.value.yen > MAX_ITEM_YEN) return err('invalid_item')
    return ok(new ExpenseItem(date, category, amount.value, memo))
  }

  get amount(): Money {
    return this.#amount
  }

  equals(other: ExpenseItem): boolean {
    return (
      this.#date === other.#date &&
      this.#category === other.#category &&
      this.#amount.equals(other.#amount) &&
      this.#memo === other.#memo
    )
  }

  toData(): ExpenseItemData {
    return {
      date: this.#date,
      category: this.#category,
      amount: this.#amount.yen,
      memo: this.#memo,
    }
  }
}
