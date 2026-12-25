import { ExpenseReport, type Item } from './base.js'

// 研修の申請：両方の上限が要る。親は1つしか選べないので、判定を写している
export class TrainingReport extends ExpenseReport {
  override addItem(item: Item): void {
    if (item.category === 'lodging') {
      const sameDay = this.items
        .filter((i) => i.category === 'lodging' && i.date === item.date)
        .reduce((sum, i) => sum + i.amount, 0)
      if (sameDay + item.amount > 15_000) {
        throw new Error('宿泊費は1日15,000円までです')
      }
    }
    if (item.category === 'meeting' && item.amount > 5_000) {
      throw new Error('会議費は1件5,000円までです')
    }
    super.addItem(item)
  }
}
