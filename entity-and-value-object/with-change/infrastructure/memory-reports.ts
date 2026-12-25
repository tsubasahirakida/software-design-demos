import {
  ExpenseReport,
  type ReportSnapshot,
} from '../domain/model/expense-report.js'
import { reportId, type ReportId } from '../domain/model/ids.js'
import type { ReportRepository } from '../domain/services/ports.js'

export function createMemoryReports(): ReportRepository {
  const snapshots = new Map<ReportId, ReportSnapshot>()
  let sequence = 0

  return {
    nextId: () => Promise.resolve(reportId(String(++sequence))),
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
