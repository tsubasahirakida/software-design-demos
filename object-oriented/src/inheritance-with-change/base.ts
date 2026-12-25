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

  // 1件ずつ addItem を呼ぶ。子クラスは、この作りを当てにしている
  addItems(items: Item[]): void {
    for (const item of items) this.addItem(item)
  }

  get total(): number {
    return this.items.reduce((sum, item) => sum + item.amount, 0)
  }
}
