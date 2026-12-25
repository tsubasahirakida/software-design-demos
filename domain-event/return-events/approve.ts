// 別案 (c)：集約をためる場所にせず、新しい状態と出来事を戻り値で返す
export type Report = {
  readonly id: string
  readonly status: 'submitted' | 'approved'
}

export type ReportApproved = {
  readonly type: 'ReportApproved'
  readonly reportId: string
  readonly occurredAt: string
}

export function approve(
  report: Report,
  at: string,
): { report: Report; events: ReportApproved[] } | 'approve_not_pending' {
  if (report.status !== 'submitted') return 'approve_not_pending'
  return {
    report: { ...report, status: 'approved' },
    events: [{ type: 'ReportApproved', reportId: report.id, occurredAt: at }],
  }
}
