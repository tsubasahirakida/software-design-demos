import type { ApprovalStore } from './approve.js'
import type { Report } from './report.js'

// 承認のテスト用の偽物。使う2つだけを書く
export function createFakeStore(initial: Report): ApprovalStore {
  const reports = new Map([[initial.id, initial]])
  return {
    findById: (id) => reports.get(id),
    save: (report) => {
      reports.set(report.id, report)
    },
  }
}
