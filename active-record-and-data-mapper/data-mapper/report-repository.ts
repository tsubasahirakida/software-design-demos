import type { ExpenseReport } from './expense-report.js'
import type { ReportMapper } from './report-mapper.js'

export function createReportRepository(mapper: ReportMapper) {
  return {
    findById: (id: string) => mapper.findById(id),
    save: (report: ExpenseReport) => mapper.save(report),
  }
}
