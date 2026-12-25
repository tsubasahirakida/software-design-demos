import { err, ok, type Result } from '../../result.js'
import type { Report } from './report.js'

export type ApprovalError = 'not_found' | 'not_submitted' | 'own_report'

// 承認が使う2つのメソッドだけを、使う側で定義する
export interface ApprovalStore {
  findById(id: string): Report | undefined
  save(report: Report): void
}

export function approve(
  store: ApprovalStore,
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
