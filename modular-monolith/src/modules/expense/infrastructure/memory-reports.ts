import { randomUUID } from 'node:crypto'
import {
  ExpenseReport,
  type ReportSnapshot,
} from '../domain/model/expense-report.js'
import { reportId, type ReportId } from '../domain/model/ids.js'
import { err, ok } from '../domain/model/result.js'
import type { ReportRepository } from '../domain/services/ports.js'

export function createMemoryReports(): ReportRepository {
  const snapshots = new Map<ReportId, ReportSnapshot>()

  return {
    nextId: () => Promise.resolve(reportId(randomUUID())),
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
    findByApplicant: (applicantId) =>
      Promise.resolve(
        [...snapshots.values()]
          .filter((snapshot) => snapshot.applicantId === applicantId)
          .map((snapshot) => ExpenseReport.reconstruct(snapshot)),
      ),
    save(report) {
      const snapshot = report.snapshot()
      const storedVersion = snapshots.get(snapshot.id)?.version ?? 0
      if (storedVersion !== snapshot.version) {
        return Promise.resolve(err('conflict'))
      }
      snapshots.set(snapshot.id, { ...snapshot, version: storedVersion + 1 })
      return Promise.resolve(ok(undefined))
    },
  }
}
