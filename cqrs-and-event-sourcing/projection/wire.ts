// 出来事を受けて一覧を更新する配線。配るのを flush まで遅らせる
import type { DomainEvent } from '../src/domain/model/events.js'
import type { Dispatcher } from '../src/infrastructure/dispatcher.js'
import type { createReportList } from './report-list.js'

export function wireDelayed(
  events: Dispatcher,
  list: ReturnType<typeof createReportList>,
) {
  const queue: DomainEvent[] = []
  const types = [
    'ReportSubmitted',
    'ReportForwardedToAccounting',
    'ReportApproved',
    'ReportRejected',
    'ReportPaid',
  ] as const
  for (const type of types) {
    events.subscribe(type, (event) => {
      queue.push(event)
    })
  }

  return function flush() {
    for (const event of queue.splice(0)) list.apply(event)
  }
}
