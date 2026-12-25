import { createNotifications } from './application/notify.js'
import { createReportService } from './application/report-service.js'
import { reportId } from './domain/model/ids.js'
import type {
  EventPublisher,
  Notifier,
  ReportRepository,
} from './domain/services/ports.js'
import { createDispatcher } from './infrastructure/dispatcher.js'
import { consoleNotifier } from './infrastructure/notifier.js'
import { createSupervisors } from './infrastructure/supervisors.js'
import { createPaymentApp } from './payment/app.js'
import { createPayments } from './payment/payments.js'
import { createApp } from './presentation/app.js'
import { toPublished } from './published.js'

type Options = {
  notifier?: Notifier
  // 実験用：配る窓口を包んで、途中で止める
  wrap?: (publisher: EventPublisher) => EventPublisher
}

// 出来事と受け手をつなぐ場所。コンテキストをまたぐ配線はここだけに書く
export function compose(
  reports: ReportRepository,
  { notifier = consoleNotifier, wrap = (p) => p }: Options = {},
) {
  const events = createDispatcher()
  const service = createReportService(
    reports,
    createSupervisors({ sato: 'suzuki' }),
    wrap(events),
    () => new Date(),
  )
  const payments = createPayments(async (e) => {
    const result = await service.markAsPaid(reportId(e.reportId))
    if (!result.ok) throw new Error(`支払い済みにできません: ${result.error}`)
  })

  const notify = createNotifications(notifier)
  events.subscribe('ReportSubmitted', notify.submitted)
  events.subscribe('ReportForwardedToAccounting', notify.forwarded)
  events.subscribe('ReportApproved', notify.approved)
  events.subscribe('ReportApproved', (e) =>
    payments.onReportApproved(toPublished(e)),
  )
  events.subscribe('ReportRejected', notify.rejected)
  events.subscribe('ReportPaid', notify.paid)

  const app = createApp(service)
  app.route('/', createPaymentApp(payments))
  return { app, service, events, payments }
}
