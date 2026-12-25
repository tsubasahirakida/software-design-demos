// (a) 状態は文字列。操作ごとに if で確かめる
import { err, ok, type Result } from '../result.js'
import type { ActionError, Actor } from './common.js'

export type Status = 'draft' | 'submitted' | 'approved' | 'rejected'

export type Report = {
  applicantId: string
  total: number
  status: Status
  rejectReason?: string
}

export const statusLabels: Record<Status, string> = {
  draft: '下書き',
  submitted: '提出済み',
  approved: '承認済み',
  rejected: '差し戻し',
}

export function submit(report: Report, by: Actor): Result<Report, ActionError> {
  if (report.applicantId !== by.userId) return err('not_applicant')
  if (report.status !== 'draft') return err('not_draft')
  return ok({ ...report, status: 'submitted' })
}

export function approve(
  report: Report,
  by: Actor,
): Result<Report, ActionError> {
  if (by.role !== 'manager') return err('not_manager')
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === by.userId) return err('own_report')
  return ok({ ...report, status: 'approved' })
}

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

export function reopen(report: Report, by: Actor): Result<Report, ActionError> {
  if (report.applicantId !== by.userId) return err('not_applicant')
  if (report.status !== 'rejected') return err('not_rejected')
  return ok({ ...report, status: 'draft', rejectReason: undefined })
}
