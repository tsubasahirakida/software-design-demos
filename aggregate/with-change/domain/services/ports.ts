import type { ExpenseReport } from '../model/expense-report.js'
import type { ReportId } from '../model/ids.js'
import type { Result } from '../model/result.js'

export interface ReportRepository {
  nextId(): Promise<ReportId>
  findById(id: ReportId): Promise<ExpenseReport | undefined>
  findAll(): Promise<ExpenseReport[]>
  // 読み込んだあとに、ほかの操作が保存していたら conflict
  save(report: ExpenseReport): Promise<Result<void, 'conflict'>>
}

export interface Notifier {
  send(to: string, message: string): void
}
