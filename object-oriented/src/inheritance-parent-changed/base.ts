export type Item = {
  date: string
  category: 'transport' | 'lodging' | 'meeting' | 'other'
  amount: number
}

export class ExpenseReport {
  protected readonly items: Item[] = []

  addItem(item: Item): void {
    this.items.push(item)
  }

  // 親だけを見れば同じ動きの書き換え。子の確認は通らなくなる
  addItems(items: Item[]): void {
    this.items.push(...items)
  }

  get total(): number {
    return this.items.reduce((sum, item) => sum + item.amount, 0)
  }
}
