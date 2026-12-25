// 明細が申請の中にあれば、同じ版を見るので、あとの保存が断られる
import { ExpenseItem } from '../src/domain/model/expense-item.js'
import {
  ExpenseReport,
  type Actor,
} from '../src/domain/model/expense-report.js'
import { employeeId, reportId } from '../src/domain/model/ids.js'
import { createMemoryReports } from '../src/infrastructure/memory-reports.js'

const sato: Actor = { userId: employeeId('sato'), role: 'applicant' }

function item(amount: number): ExpenseItem {
  const result = ExpenseItem.create({
    date: '2026-12-01',
    category: 'other',
    amount,
    memo: '',
  })
  if (!result.ok) throw new Error(result.error)
  return result.value
}

export async function submitWhileAddingItem() {
  const reports = createMemoryReports()
  const id = reportId('1')
  const draft = ExpenseReport.create(id, sato.userId)
  draft.addItem(sato, item(1200))
  await reports.save(draft)

  // 1. 明細を足す操作と、2. 提出の操作が、同じ版を読む
  const forAdd = (await reports.findById(id))!
  const forSubmit = (await reports.findById(id))!

  forSubmit.submit(sato)
  await reports.save(forSubmit)

  forAdd.addItem(sato, item(50_000))
  const added = await reports.save(forAdd)

  const stored = (await reports.findById(id))!
  return {
    added: added.ok ? 'saved' : added.error,
    status: stored.status,
    items: stored.items.map((i) => i.amount.yen),
  }
}
