import type { DatabaseSync } from 'node:sqlite'
import { createNotifications } from './application/notify.js'
import { createReportService } from './application/report-service.js'
import { reportId } from './domain/model/ids.js'
import type { Notifier } from './domain/services/ports.js'
import { createDispatcher } from './infrastructure/dispatcher.js'
import { consoleNotifier } from './infrastructure/notifier.js'
import { createSqliteQueries } from './infrastructure/sqlite-queries.js'
import { createSqliteReports } from './infrastructure/sqlite-reports.js'
import { createSupervisors } from './infrastructure/supervisors.js'
import { createPaymentApp } from './payment/app.js'
import { createPayments } from './payment/payments.js'
import { createApp } from './presentation/app.js'
import { toPublished } from './published.js'

// 出来事と受け手をつなぐ場所。コンテキストをまたぐ配線はここだけに書く
export function compose(
  db: DatabaseSync,
  notifier: Notifier = consoleNotifier,
) {
  const events = createDispatcher()
  // 書く側と読む側は、同じ DB を使う
  const reports = createSqliteReports(db)
  const queries = createSqliteQueries(db)
  const service = createReportService(
    reports,
    createSupervisors({ sato: 'suzuki' }),
    events,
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

  const app = createApp(service, queries)
  app.route('/', createPaymentApp(payments))
  return { app, service, events, payments }
}
