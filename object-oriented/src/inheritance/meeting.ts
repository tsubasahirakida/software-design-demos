import { ExpenseReport, type Item } from './base.js'

// 打ち合わせの申請：会議費は1件5,000円まで
export class MeetingReport extends ExpenseReport {
  override addItem(item: Item): void {
    if (item.category === 'meeting' && item.amount > 5_000) {
      throw new Error('会議費は1件5,000円までです')
    }
    super.addItem(item)
  }
}
