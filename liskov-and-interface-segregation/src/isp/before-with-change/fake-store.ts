import type { Report, ReportStore } from './report-store.js'

// 承認のテスト用の偽物。使わないメソッドも書かないと型が合わない
export function createFakeStore(initial: Report): ReportStore {
  const reports = new Map([[initial.id, initial]])
  return {
    findById: (id) => reports.get(id),
    save: (report) => {
      reports.set(report.id, report)
    },
    monthlyTotal: () => 0,
    exportAll: () => '',
  }
}
