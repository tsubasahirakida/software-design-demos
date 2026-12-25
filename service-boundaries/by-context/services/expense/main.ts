// 経費申請サービス。中の構造は第37章の expense モジュールのまま
import { Hono } from 'hono'
import { DatabaseSync } from 'node:sqlite'
import { createCaller } from '../../../platform/call.js'
import { listen } from '../../../platform/serve.js'
import { createNotifications } from './application/notify.js'
import { createReportService } from './application/report-service.js'
import { reportId } from './domain/model/ids.js'
import {
  createApplicantNames,
  createNotifier,
  createPaymentRequests,
  createSupervisorDirectory,
} from './infrastructure/clients.js'
import { createDispatcher } from './infrastructure/dispatcher.js'
import { createSqliteQueries } from './infrastructure/sqlite-queries.js'
import { createSqliteReports } from './infrastructure/sqlite-reports.js'
import { createApp } from './presentation/app.js'
import { toPublished } from './published.js'

const call = createCaller('expense')
const db = new DatabaseSync(':memory:')

// 受け手の失敗を、そのまま呼び出し元に返す（素朴な同期の形）。
// IGNORE_RECEIVER_FAILURES=1 なら、第34章と同じく記録して続ける
const events = createDispatcher(
  process.env.IGNORE_RECEIVER_FAILURES === '1'
    ? undefined
    : (_event, error) => {
        throw error
      },
)

const service = createReportService(
  createSqliteReports(db),
  createSupervisorDirectory(call),
  events,
  () => new Date(),
)
const notify = createNotifications(createNotifier(call))
const requestPayment = createPaymentRequests(call)
events.subscribe('ReportSubmitted', notify.submitted)
events.subscribe('ReportForwardedToAccounting', notify.forwarded)
events.subscribe('ReportApproved', notify.approved)
events.subscribe('ReportApproved', (e) => requestPayment(toPublished(e)))
events.subscribe('ReportRejected', notify.rejected)
events.subscribe('ReportPaid', notify.paid)

const app = new Hono()

// 支払いサービスから呼ばれる。利用者向けではない
app.post('/reports/:id/mark-paid', async (c) => {
  const result = await service.markAsPaid(reportId(c.req.param('id')))
  return result.ok ? c.json(result.value) : c.json({ error: result.error }, 409)
})
app.route(
  '/',
  createApp(service, createSqliteQueries(db, createApplicantNames(call))),
)

listen(app)
