// (c) に「経理の承認待ち」を足したが、差し戻しを直し忘れた版。型検査で落ちる
import { err, ok, type Result } from '../../result.js'
import { assertNever, type ActionError, type Actor } from '../common.js'

type Base = { applicantId: string; total: number }

export type Report = Base &
  (
    | { status: 'draft' }
    | { status: 'submitted' }
    | { status: 'awaiting_accounting'; managerId: string }
    | { status: 'approved'; approvedBy: string }
    | { status: 'rejected'; reason: string }
  )

const base = ({ applicantId, total }: Report): Base => ({ applicantId, total })

export const statusLabels: Record<Report['status'], string> = {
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
  switch (report.status) {
    case 'submitted':
      if (by.role !== 'manager') return err('not_manager')
      if (report.applicantId === by.userId) return err('own_report')
      return ok(
        report.total >= 100_000
          ? {
              ...base(report),
              status: 'awaiting_accounting',
              managerId: by.userId,
            }
          : { ...base(report), status: 'approved', approvedBy: by.userId },
      )
    case 'awaiting_accounting':
      if (by.role !== 'accounting') return err('not_accounting')
      if (report.applicantId === by.userId) return err('own_report')
      return ok({ ...base(report), status: 'approved', approvedBy: by.userId })
    case 'draft':
    case 'approved':
    case 'rejected':
      return err('not_submitted')
    default:
      return assertNever(report)
  }
}

// ここから下の3つは直し忘れ：(c) の元のコードのまま
export function submit(report: Report, by: Actor): Result<Report, ActionError> {
  if (report.applicantId !== by.userId) return err('not_applicant')
  switch (report.status) {
    case 'draft':
      return ok({ ...base(report), status: 'submitted' })
    case 'submitted':
    case 'approved':
    case 'rejected':
      return err('not_draft')
    default:
      return assertNever(report)
  }
}

export function reopen(report: Report, by: Actor): Result<Report, ActionError> {
  if (report.applicantId !== by.userId) return err('not_applicant')
  switch (report.status) {
    case 'rejected':
      return ok({ ...base(report), status: 'draft' })
    case 'draft':
    case 'submitted':
    case 'approved':
      return err('not_rejected')
    default:
      return assertNever(report)
  }
}

export function reject(
  report: Report,
  by: Actor,
  reason: string,
): Result<Report, ActionError> {
  if (by.role !== 'manager') return err('not_manager')
  switch (report.status) {
    case 'submitted':
      if (report.applicantId === by.userId) return err('own_report')
      return ok({ ...base(report), status: 'rejected', reason })
    case 'draft':
    case 'approved':
    case 'rejected':
      return err('not_submitted')
    default:
      return assertNever(report)
  }
}
