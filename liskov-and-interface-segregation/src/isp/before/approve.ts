import { err, ok, type Result } from '../../result.js'
import type { Report, ReportStore } from './report-store.js'

export type ApprovalError = 'not_found' | 'not_submitted' | 'own_report'

// 使うのは findById と save だけ
export function approve(
  store: ReportStore,
  reportId: string,
  approverId: string,
): Result<Report, ApprovalError> {
  const report = store.findById(reportId)
  if (!report) return err('not_found')
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === approverId) return err('own_report')

  const approved: Report = { ...report, status: 'approved' }
  store.save(approved)
  return ok(approved)
}
