import { err, ok, type Result } from '../result.js'

export const CATEGORIES = ['transport', 'lodging', 'meeting', 'other'] as const
export type Category = (typeof CATEGORIES)[number]

// 画面や API から来る、まだ信用できない入力
export type ItemInput = {
  date: string
  category: string
  amount: number
  memo: string
}

export type ItemError = 'invalid_date' | 'unknown_category' | 'invalid_amount'

const isCategory = (value: string): value is Category =>
  (CATEGORIES as readonly string[]).includes(value)

export class ExpenseItem {
  readonly date: string
  readonly category: Category
  readonly memo: string
  // # 付きのフィールドがあると、同じ形を手で書いた値は ExpenseItem にならない
  readonly #amount: number

  // new を外から呼べないので、作る道は create だけになる
  private constructor(
    date: string,
    category: Category,
    amount: number,
    memo: string,
  ) {
    this.date = date
    this.category = category
    this.memo = memo
    this.#amount = amount
  }

  get amount(): number {
    return this.#amount
  }

  static create(input: ItemInput): Result<ExpenseItem, ItemError> {
    const { date, category, amount, memo } = input
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return err('invalid_date')
    if (!isCategory(category)) return err('unknown_category')
    if (!Number.isInteger(amount) || amount < 1) return err('invalid_amount')
    return ok(new ExpenseItem(date, category, amount, memo))
  }
}
