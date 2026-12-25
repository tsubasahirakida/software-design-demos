import {
  ExpenseReport,
  type ReportSnapshot,
} from '../domain/model/expense-report.js'
import type { ReportRepository } from '../domain/services/ports.js'

export function createMemoryReports(): ReportRepository {
  const snapshots = new Map<string, ReportSnapshot>()
  let sequence = 0

  return {
    nextId: () => Promise.resolve(String(++sequence)),
    findById(id) {
      const snapshot = snapshots.get(id)
      return Promise.resolve(snapshot && ExpenseReport.reconstruct(snapshot))
    },
    findAll: () =>
      Promise.resolve(
        [...snapshots.values()].map((snapshot) =>
          ExpenseReport.reconstruct(snapshot),
        ),
      ),
    save(report) {
      snapshots.set(report.id, report.snapshot())
      return Promise.resolve()
    },
  }
}
