import { ExpenseReport, type Item } from './base.js'

// 出張の申請：宿泊費は1日15,000円まで
export class TravelReport extends ExpenseReport {
  override addItem(item: Item): void {
    if (item.category === 'lodging') {
      const sameDay = this.items
        .filter((i) => i.category === 'lodging' && i.date === item.date)
        .reduce((sum, i) => sum + i.amount, 0)
      if (sameDay + item.amount > 15_000) {
        throw new Error('宿泊費は1日15,000円までです')
      }
    }
    super.addItem(item)
  }
}
