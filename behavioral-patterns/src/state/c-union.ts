// (c) 状態ごとに持てるデータを、判別可能な共用体型で分ける
import { err, ok, type Result } from '../result.js'
import { assertNever, type ActionError, type Actor } from './common.js'

type Base = { applicantId: string; total: number }

export type Report = Base &
  (
    | { status: 'draft' }
    | { status: 'submitted' }
    | { status: 'approved'; approvedBy: string }
    | { status: 'rejected'; reason: string }
  )

// 状態ごとのデータを引き継がないように、共通の項目だけを取り出す
const base = ({ applicantId, total }: Report): Base => ({ applicantId, total })

export const statusLabels: Record<Report['status'], string> = {
  draft: '下書き',
  submitted: '提出済み',
  approved: '承認済み',
  rejected: '差し戻し',
}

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

export function approve(
  report: Report,
  by: Actor,
): Result<Report, ActionError> {
  if (by.role !== 'manager') return err('not_manager')
  switch (report.status) {
    case 'submitted':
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
