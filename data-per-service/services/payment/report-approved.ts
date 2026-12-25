// 支払いが受け取る形（腐敗防止層）。経費申請の型は import できないので、自分の側で定義して確かめる
export type ReportApproved = {
  eventId: string
  reportId: string
  applicantId: string
  amountYen: number
}

export function parseReportApproved(body: unknown): ReportApproved | undefined {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('type' in body) ||
    !('version' in body) ||
    !('eventId' in body) ||
    !('reportId' in body) ||
    !('applicantId' in body) ||
    !('amountYen' in body) ||
    body.type !== 'expense.report_approved' ||
    body.version !== 1 ||
    typeof body.eventId !== 'string' ||
    typeof body.reportId !== 'string' ||
    typeof body.applicantId !== 'string' ||
    typeof body.amountYen !== 'number'
  ) {
    return undefined
  }
  // 使う項目だけを取り出す。相手が項目を足しても壊れない
  const { eventId, reportId, applicantId, amountYen } = body
  return { eventId, reportId, applicantId, amountYen }
}
