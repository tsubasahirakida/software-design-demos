// 悪い例：ルールを全部ドメインサービスに書く（経理の承認を入れた後）
import type { Actor, Report } from './report.js'

const ACCOUNTING_THRESHOLD = 100_000

export function approve(report: Report, actor: Actor, supervisorId: string) {
  if (
    report.status !== 'submitted' &&
    report.status !== 'awaiting_accounting'
  ) {
    return 'approve_not_pending'
  }
  const reviewer =
    report.status === 'submitted' ? 'manager' : ('accounting' as const)
  if (actor.role !== reviewer) return 'approve_wrong_role'
  if (actor.userId === report.applicantId) return 'approve_own_report'
  if (reviewer === 'manager' && actor.userId !== supervisorId)
    return 'approve_not_supervisor'
  report.approvals.push(actor.userId)
  const total = report.amounts.reduce((sum, amount) => sum + amount, 0)
  report.status =
    report.status === 'submitted' && total >= ACCOUNTING_THRESHOLD
      ? 'awaiting_accounting'
      : 'approved'
  return 'ok'
}

export function reject(report: Report, actor: Actor, supervisorId: string) {
  if (
    report.status !== 'submitted' &&
    report.status !== 'awaiting_accounting'
  ) {
    return 'reject_not_pending'
  }
  const reviewer =
    report.status === 'submitted' ? 'manager' : ('accounting' as const)
  if (actor.role !== reviewer) return 'reject_wrong_role'
  if (actor.userId === report.applicantId) return 'reject_own_report'
  if (reviewer === 'manager' && actor.userId !== supervisorId)
    return 'reject_not_supervisor'
  report.approvals = []
  report.status = 'rejected'
  return 'ok'
}
