import type { ExpenseReport } from '../model/expense-report.js'

export interface ReportRepository {
  nextId(): Promise<string>
  findById(id: string): Promise<ExpenseReport | undefined>
  findAll(): Promise<ExpenseReport[]>
  save(report: ExpenseReport): Promise<void>
}

export interface Notifier {
  send(to: string, message: string): void
}
