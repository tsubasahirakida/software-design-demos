// 公表された言語：経費申請が、ほかのコンテキストに向けて約束する形
import type { EventOf } from './domain/model/events.js'

export type PublishedReportApproved = {
  type: 'expense.report_approved'
  version: 1
  eventId: string
  reportId: string
  applicantId: string
  amountYen: number
}

// 中の出来事を、外へ出す形に詰め替える。内部の名前や型は出さない
export function toPublished(
  event: EventOf<'ReportApproved'>,
): PublishedReportApproved {
  return {
    type: 'expense.report_approved',
    version: 1,
    eventId: event.eventId,
    reportId: event.reportId,
    applicantId: event.applicantId,
    amountYen: event.amountYen,
  }
}
