// (a) に「経理の承認待ち」を足したが、差し戻しを直し忘れた版。型検査は通る
import { err, ok, type Result } from '../../result.js'
import type { ActionError, Actor } from '../common.js'

export type Status =
  'draft' | 'submitted' | 'awaiting_accounting' | 'approved' | 'rejected'

export type Report = {
  applicantId: string
  total: number
  status: Status
  rejectReason?: string
}

export const statusLabels: Record<Status, string> = {
  draft: '下書き',
  submitted: '提出済み',
  awaiting_accounting: '経理の承認待ち',
  approved: '承認済み',
  rejected: '差し戻し',
}

export function approve(
  report: Report,
  by: Actor,
): Result<Report, ActionError> {
  if (report.status === 'awaiting_accounting') {
    if (by.role !== 'accounting') return err('not_accounting')
    if (report.applicantId === by.userId) return err('own_report')
    return ok({ ...report, status: 'approved' })
  }
  if (by.role !== 'manager') return err('not_manager')
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === by.userId) return err('own_report')
  const status = report.total >= 100_000 ? 'awaiting_accounting' : 'approved'
  return ok({ ...report, status })
}

// 直し忘れ：経理の承認待ちを差し戻せない
export function reject(
  report: Report,
  by: Actor,
  reason: string,
): Result<Report, ActionError> {
  if (by.role !== 'manager') return err('not_manager')
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === by.userId) return err('own_report')
  return ok({ ...report, status: 'rejected', rejectReason: reason })
}
