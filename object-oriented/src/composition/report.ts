export type Item = {
  date: string
  category: 'transport' | 'lodging' | 'meeting' | 'other'
  amount: number
}

// 追加してよければ undefined、だめなら理由を返す部品
export type LimitRule = (
  items: readonly Item[],
  next: Item,
) => string | undefined

export class ExpenseReport {
  readonly #rules: readonly LimitRule[]
  readonly #items: Item[] = []

  constructor(rules: readonly LimitRule[]) {
    this.#rules = rules
  }

  addItem(item: Item): void {
    for (const rule of this.#rules) {
      const error = rule(this.#items, item)
      if (error) throw new Error(error)
    }
    this.#items.push(item)
  }

  addItems(items: Item[]): void {
    for (const item of items) this.addItem(item)
  }

  get total(): number {
    return this.#items.reduce((sum, item) => sum + item.amount, 0)
  }
}
