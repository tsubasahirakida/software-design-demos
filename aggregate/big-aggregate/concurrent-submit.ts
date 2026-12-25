import type { Actor } from '../src/domain/model/expense-report.js'
import { ExpenseItem } from '../src/domain/model/expense-item.js'
import { ExpenseReport } from '../src/domain/model/expense-report.js'
import { employeeId, reportId } from '../src/domain/model/ids.js'
import { createMemoryReports } from '../src/infrastructure/memory-reports.js'
import { createDepartments } from './department.js'

const actors: Actor[] = Array.from({ length: 10 }, (_, i) => ({
  userId: employeeId(`user${i + 1}`),
  role: 'applicant',
}))

// 明細が1件ある下書きを、1人に1つ作る
function draftOf(actor: Actor, index: number): ExpenseReport {
  const report = ExpenseReport.create(reportId(`${index + 1}`), actor.userId)
  const item = ExpenseItem.create({
    date: '2026-12-01',
    category: 'transport',
    amount: 1200,
    memo: '',
  })
  if (item.ok) report.addItem(actor, item.value)
  return report
}

// 10人が同時に読み込んで、自分の申請を提出して、順に保存する
export function submitInDepartment() {
  const departments = createDepartments({
    id: 'sales',
    reports: actors.map((actor, i) => draftOf(actor, i).snapshot()),
    version: 0,
  })
  const loaded = actors.map(() => departments.find())
  const results = actors.map((actor, i) => {
    const department = loaded[i]!
    department.submit(reportId(`${i + 1}`), actor)
    return departments.save(department)
  })
  return {
    loadedPerRequest: loaded[0]!.loadedReports,
    saved: results.filter((r) => r.ok).length,
    conflicts: results.filter((r) => !r.ok).length,
  }
}

export async function submitPerReport() {
  const reports = createMemoryReports()
  for (const [i, actor] of actors.entries()) {
    await reports.save(draftOf(actor, i))
  }
  const loaded = await Promise.all(
    actors.map((_, i) => reports.findById(reportId(`${i + 1}`))),
  )
  const results = []
  for (const [i, actor] of actors.entries()) {
    const report = loaded[i]!
    report.submit(actor)
    results.push(await reports.save(report))
  }
  return {
    saved: results.filter((r) => r.ok).length,
    conflicts: results.filter((r) => !r.ok).length,
  }
}
