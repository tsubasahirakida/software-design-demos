import type { ExpenseReport } from './report.js'

export class ReportStatusChanger {
  toSubmitted(report: ExpenseReport, purpose: string): ExpenseReport {
    return { ...report, status: 'submitted', purpose }
  }
}
