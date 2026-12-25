import type { ExpenseReport } from '../model/expense-report.js'
import type { ReportId } from '../model/ids.js'

export interface ReportRepository {
  nextId(): Promise<ReportId>
  findById(id: ReportId): Promise<ExpenseReport | undefined>
  findAll(): Promise<ExpenseReport[]>
  save(report: ExpenseReport): Promise<void>
}

export interface Notifier {
  send(to: string, message: string): void
}
