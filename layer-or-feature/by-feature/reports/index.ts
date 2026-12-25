import { createReportService } from './application/report-service.js'
import type {
  ExpenseReport,
  Failure,
  ReportChange,
  Status,
} from './domain/model/expense-report.js'
import type { Result } from './domain/model/result.js'
import type { Notifier } from './domain/services/ports.js'
import { createMemoryReports } from './infrastructure/memory-reports.js'
import { createReportsRoutes } from './presentation/routes.js'

export type { Actor } from './domain/model/expense-report.js'

export type ReportTransition = (
  id: string,
  apply: (
    report: Pick<ExpenseReport, 'approve' | 'reject' | 'pay'>,
  ) => Result<ReportChange, Failure>,
) => Promise<Result<{ status: Status }, Failure>>

export function createReportsModule(notifier: Notifier) {
  const repository = createMemoryReports()
  const service = createReportService(repository, notifier)
  const transition: ReportTransition = service.transition

  return { routes: createReportsRoutes(service), transition }
}
