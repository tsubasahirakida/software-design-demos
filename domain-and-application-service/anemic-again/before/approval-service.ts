// 悪い例：ルールを全部ドメインサービスに書く（経理の承認を入れる前）
import type { Actor, Report } from './report.js'

export function approve(report: Report, actor: Actor, supervisorId: string) {
  if (report.status !== 'submitted') return 'approve_not_pending'
  if (actor.role !== 'manager') return 'approve_wrong_role'
  if (actor.userId === report.applicantId) return 'approve_own_report'
  if (actor.userId !== supervisorId) return 'approve_not_supervisor'
  report.approvals.push(actor.userId)
  report.status = 'approved'
  return 'ok'
}

export function reject(report: Report, actor: Actor, supervisorId: string) {
  if (report.status !== 'submitted') return 'reject_not_pending'
  if (actor.role !== 'manager') return 'reject_wrong_role'
  if (actor.userId === report.applicantId) return 'reject_own_report'
  if (actor.userId !== supervisorId) return 'reject_not_supervisor'
  report.approvals = []
  report.status = 'rejected'
  return 'ok'
}
