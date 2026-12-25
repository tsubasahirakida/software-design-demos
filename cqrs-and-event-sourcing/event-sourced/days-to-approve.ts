// あとから足した読み取りモデル：提出から承認までの日数
import type { ReportEvent } from './events.js'

const DAY = 24 * 60 * 60 * 1000

export function daysToApprove(
  stream: readonly { streamId: string; event: ReportEvent }[],
) {
  const submittedAt = new Map<string, number>()
  const days: Record<string, number> = {}
  for (const { streamId, event } of stream) {
    if (event.type === 'ReportSubmitted') {
      submittedAt.set(streamId, Date.parse(event.at))
    }
    const from = submittedAt.get(streamId)
    if (event.type === 'ReportApproved' && from !== undefined) {
      days[streamId] = (Date.parse(event.at) - from) / DAY
    }
  }
  return days
}
