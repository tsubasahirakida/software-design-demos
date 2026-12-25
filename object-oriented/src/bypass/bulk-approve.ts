import type { ExpenseReport } from '../after/report.js'

// カプセル化した版で、すり抜けを試す。型検査が通らないことを確かめるためのファイル
export function bulkApprove(reports: ExpenseReport[]): void {
  for (const report of reports) {
    report.status = 'approved'
    report.#status = 'approved'
  }
}
