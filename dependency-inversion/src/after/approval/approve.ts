import { err, ok, type Result } from '../../result.js'
import type { Notifier, ReportRepository } from './ports.js'
import type { Actor, ApprovalError, Report } from './report.js'

export type Dependencies = Readonly<{
  reports: ReportRepository
  notifier: Notifier
}>

export function approve(
  { reports, notifier }: Dependencies,
  reportId: string,
  by: Actor,
): Result<Report, ApprovalError> {
  const report = reports.findById(reportId)
  if (!report) return err('not_found')
  if (by.role !== 'manager') return err('not_manager')
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === by.userId) return err('own_report')

  const approved: Report = { ...report, status: 'approved' }
  reports.save(approved)
  notifier.send(report.applicantId, `申請 ${report.id} が承認されました`)
  return ok(approved)
}
