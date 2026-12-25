// 本線の窓口の偽物。出し入れに要るものだけ
import {
  ExpenseReport,
  type ReportSnapshot,
} from '../src/domain/model/expense-report.js'
import { reportId, type ReportId } from '../src/domain/model/ids.js'
import { ok } from '../src/domain/model/result.js'
import type { ReportRepository } from '../src/domain/services/ports.js'

export function createLeanFake(): ReportRepository {
  const snapshots = new Map<ReportId, ReportSnapshot>()

  return {
    nextId: () => Promise.resolve(reportId('1')),
    findById: (id) => {
      const s = snapshots.get(id)
      return Promise.resolve(s && ExpenseReport.reconstruct(s))
    },
    findAll: () =>
      Promise.resolve(
        [...snapshots.values()].map((s) => ExpenseReport.reconstruct(s)),
      ),
    save: (report) => {
      snapshots.set(report.id, report.snapshot())
      return Promise.resolve(ok(undefined))
    },
  }
}
