import { ExpenseItem } from '../src/modules/expense/domain/model/expense-item.js'
import {
  ExpenseReport,
  type Actor,
} from '../src/modules/expense/domain/model/expense-report.js'
import {
  employeeId,
  type ReportId,
} from '../src/modules/expense/domain/model/ids.js'

export const sato: Actor = { userId: employeeId('sato'), role: 'applicant' }
export const suzuki: Actor = { userId: employeeId('suzuki'), role: 'manager' }

export const at = '2026-12-25T00:00:00.000Z'

// 明細が2件ある下書き
export function draft(id: ReportId, amounts = [1200, 800]): ExpenseReport {
  const report = ExpenseReport.create(id, sato.userId)
  for (const amount of amounts) {
    const item = ExpenseItem.create({
      date: '2026-12-01',
      category: 'transport',
      amount,
      memo: '',
    })
    if (!item.ok) throw new Error(item.error)
    report.addItem(sato, item.value)
  }
  return report
}
