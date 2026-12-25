import { err, ok, type Result } from '../result.js'
import { sendMail } from './mail.js'
import { findReport, saveReport, type Report } from './sqlite-store.js'

export type Actor = Readonly<{ userId: string; role: 'employee' | 'manager' }>
export type ApprovalError =
  'not_found' | 'not_manager' | 'not_submitted' | 'own_report'

// 業務のルールが、SQLite とメールの実装を名指しで import している
export function approve(
  reportId: string,
  by: Actor,
): Result<Report, ApprovalError> {
  const report = findReport(reportId)
  if (!report) return err('not_found')
  if (by.role !== 'manager') return err('not_manager')
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === by.userId) return err('own_report')

  const approved: Report = { ...report, status: 'approved' }
  saveReport(approved)
  sendMail(report.applicantId, `申請 ${report.id} が承認されました`)
  return ok(approved)
}
