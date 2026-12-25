// 経費申請サービス。中の構造は第37章の expense モジュールのまま
import { Hono } from 'hono'
import { createCaller } from '../../platform/call.js'
import { openDatabase } from '../../platform/database.js'
import { withCircuitBreaker, withRetry } from '../../platform/resilience.js'
import { listen, note } from '../../platform/serve.js'
import { createNotifications } from './application/notify.js'
import { createReportService } from './application/report-service.js'
import { reportId } from './domain/model/ids.js'
import { parseEmployeeChanged } from './employee-changed.js'
import {
  createApplicantNames,
  createApplicantNamesOneByOne,
  createDirectPaymentRequests,
  createNotifier,
  createPaymentRequests,
  createSupervisorDirectory,
} from './infrastructure/clients.js'
import { createDispatcher } from './infrastructure/dispatcher.js'
import { createEmployeeCopies } from './infrastructure/employee-copies.js'
import { createSqliteQueries } from './infrastructure/sqlite-queries.js'
import { createSqliteReports } from './infrastructure/sqlite-reports.js'
import { parsePaymentCompleted } from './payment-completed.js'
import { createApp } from './presentation/app.js'
import { toPublished } from './published.js'

// 呼び出しの守り方は、環境変数で切り替えられる。指定しなければ全部有効
const env = (name: string, fallback: number) =>
  Number(process.env[name] ?? fallback)

const onRetry = (attempt: number, waitMs: number, error: Error) =>
  note(`[再試行 ${attempt}回目] ${waitMs}ms 待つ: ${error.message}`)

// 組織への呼び出し：打ち切り、サーキットブレーカー、リトライの順に重ねる
let organization = createCaller('expense', env('ORG_TIMEOUT_MS', 1000))
if (process.env.ORG_BREAKER !== '0') {
  organization = withCircuitBreaker(organization, {
    threshold: 3,
    resetMs: 1000,
    onChange: (from, to) => note(`[ブレーカー] ${from} → ${to}`),
  })
}
organization = withRetry(organization, {
  retries: env('ORG_RETRIES', 2),
  onRetry,
})

const broker = createCaller('expense', 1000)
const payment = withRetry(
  createCaller('expense', env('PAYMENT_TIMEOUT_MS', 1000)),
  { retries: env('PAYMENT_RETRIES', 2), onRetry },
)

const db = openDatabase('expense')

// 組織のデータを、手元の写しから読むか（既定）、そのつど聞くか
const copies = createEmployeeCopies(db)
const askOrganization = process.env.ORG_DATA === 'ask'
const ask =
  process.env.NAMES === 'one-by-one'
    ? createApplicantNamesOneByOne(organization)
    : createApplicantNames(organization)
const supervisors = askOrganization
  ? createSupervisorDirectory(organization)
  : copies.supervisors
const names = askOrganization ? ask : copies.names

// 受け手が失敗しても、保存した操作は成功のまま返す（第34章の形）
const events = createDispatcher((event, error) => {
  const reason = error instanceof Error ? error.message : String(error)
  note(`[受け手の失敗] ${event.type}: ${reason}`)
})

const service = createReportService(
  createSqliteReports(db),
  supervisors,
  events,
  () => new Date(),
)
const notify = createNotifications(createNotifier(broker))
const requestPayment =
  process.env.DELIVERY === 'http'
    ? createDirectPaymentRequests(payment)
    : createPaymentRequests(broker)
events.subscribe('ReportSubmitted', notify.submitted)
events.subscribe('ReportForwardedToAccounting', notify.forwarded)
events.subscribe('ReportApproved', notify.approved)
events.subscribe('ReportApproved', (e) => requestPayment(toPublished(e)))
events.subscribe('ReportRejected', notify.rejected)
events.subscribe('ReportPaid', notify.paid)

const app = new Hono()

// 仲介役から届く。利用者向けではない
app.post('/events/payment-completed', async (c) => {
  const event = parsePaymentCompleted(await c.req.json().catch(() => null))
  if (!event) return c.json({ error: '出来事の形が正しくありません' }, 400)
  // 支払済みの申請に2回目が届いても、markAsPaid は何も変えずに成功を返す
  const result = await service.markAsPaid(reportId(event.reportId))
  return result.ok ? c.json(result.value) : c.json({ error: result.error }, 409)
})
app.post('/events/employee-changed', async (c) => {
  const event = parseEmployeeChanged(await c.req.json().catch(() => null))
  if (!event) return c.json({ error: '出来事の形が正しくありません' }, 400)
  copies.apply(event)
  return c.json({ accepted: true }, 202)
})

app.route('/', createApp(service, createSqliteQueries(db, names)))

listen(app)
