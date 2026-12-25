// テスト用の偽物は、使わないメソッドも全部そろえないと型が通らない
import {
  ExpenseReport,
  type ReportSnapshot,
  type Status,
} from '../src/domain/model/expense-report.js'
import { reportId, type ReportId } from '../src/domain/model/ids.js'
import { ok } from '../src/domain/model/result.js'
import type { BloatedReportRepository } from './bloated-repository.js'

export function createBloatedFake(): BloatedReportRepository {
  const snapshots = new Map<ReportId, ReportSnapshot>()
  const all = () =>
    [...snapshots.values()].map((s) => ExpenseReport.reconstruct(s))
  const where = (test: (report: ExpenseReport) => boolean) =>
    Promise.resolve(all().filter(test))
  const sumBy = (keys: (s: ReportSnapshot) => [string, number][]) => {
    const totals: Record<string, number> = {}
    for (const [key, yen] of [...snapshots.values()].flatMap(keys)) {
      totals[key] = (totals[key] ?? 0) + yen
    }
    return Promise.resolve(totals)
  }

  return {
    nextId: () => Promise.resolve(reportId('1')),
    findById: (id) => {
      const s = snapshots.get(id)
      return Promise.resolve(s && ExpenseReport.reconstruct(s))
    },
    findAll: () => Promise.resolve(all()),
    save: (report) => {
      snapshots.set(report.id, report.snapshot())
      return Promise.resolve(ok(undefined))
    },
    findByApplicant: (applicantId) =>
      where((r) => r.applicantId === applicantId),
    findByStatus: (status) => where((r) => r.status === status),
    findByApplicantAndStatus: (applicantId, status) =>
      where((r) => r.applicantId === applicantId && r.status === status),
    findByTotalAtLeast: (yen) => where((r) => r.total.yen >= yen),
    countByStatus: () => {
      const counts: Partial<Record<Status, number>> = {}
      for (const r of all()) counts[r.status] = (counts[r.status] ?? 0) + 1
      return Promise.resolve(counts)
    },
    totalByApplicant: () =>
      sumBy((s) => s.items.map((i) => [s.applicantId, i.amount])),
    totalByCategory: () =>
      sumBy((s) => s.items.map((i) => [i.category, i.amount])),
    totalByMonth: () =>
      sumBy((s) => s.items.map((i) => [i.date.slice(0, 7), i.amount])),
  }
}
