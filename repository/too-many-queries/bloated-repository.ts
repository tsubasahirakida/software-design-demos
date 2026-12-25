// 悪い例: 画面と集計のための読み取りを、全部リポジトリに足していく
import type {
  ExpenseReport,
  Status,
} from '../src/domain/model/expense-report.js'
import type { EmployeeId } from '../src/domain/model/ids.js'
import type { ReportRepository } from '../src/domain/services/ports.js'

export interface BloatedReportRepository extends ReportRepository {
  findByApplicant(applicantId: EmployeeId): Promise<ExpenseReport[]>
  findByStatus(status: Status): Promise<ExpenseReport[]>
  findByApplicantAndStatus(
    applicantId: EmployeeId,
    status: Status,
  ): Promise<ExpenseReport[]>
  findByTotalAtLeast(yen: number): Promise<ExpenseReport[]>
  countByStatus(): Promise<Partial<Record<Status, number>>>
  totalByApplicant(): Promise<Record<string, number>>
  totalByCategory(): Promise<Record<string, number>>
  totalByMonth(): Promise<Record<string, number>>
}
