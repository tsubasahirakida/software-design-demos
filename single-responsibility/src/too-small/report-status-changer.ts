import type { ExpenseReport } from './report.js'

export class ReportStatusChanger {
  toSubmitted(report: ExpenseReport): ExpenseReport {
    return { ...report, status: 'submitted' }
  }
}
