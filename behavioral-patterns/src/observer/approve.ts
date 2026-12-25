// 承認の側は、誰が受け取るかを知らない
import { err, ok, type Result } from '../result.js'
import type { Listener } from './events.js'

export type Report = {
  id: string
  applicantId: string
  total: number
  status: 'submitted' | 'approved'
}

export function approve(
  report: Report,
  by: string,
  publish: Listener,
): Result<Report, 'not_submitted' | 'own_report'> {
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === by) return err('own_report')

  publish({
    reportId: report.id,
    applicantId: report.applicantId,
    total: report.total,
  })
  return ok({ ...report, status: 'approved' })
}
