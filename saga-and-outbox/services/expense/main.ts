// 経費申請サービス
import { Hono } from 'hono'
import { openDatabase } from '../../platform/database.js'
import { createOutbox, type Message } from '../../platform/outbox.js'
import { createSender } from '../../platform/sender.js'
import { listen, note } from '../../platform/serve.js'
import { createReportService } from './application/report-service.js'
import type { ReportRepository } from './domain/services/ports.js'
import { reportId } from './domain/model/ids.js'
import { parseEmployeeChanged } from './employee-changed.js'
import { createChoreography } from './flow/choreography.js'
import { createOrchestration } from './flow/orchestration.js'
import { createEmployeeCopies } from './infrastructure/employee-copies.js'
import { createJournal } from './infrastructure/journal.js'
import { createSqliteQueries } from './infrastructure/sqlite-queries.js'
import { createSqliteReports } from './infrastructure/sqlite-reports.js'
import { parsePaymentCompleted, parsePaymentFailed } from './payment-events.js'
import { createApp } from './presentation/app.js'

const db = openDatabase('expense')
const copies = createEmployeeCopies(db)
const outbox = createOutbox(db, 'expense_outbox')
const send = createSender('expense')

// OUTBOX=0 は、比べるための形。保存したあとで、直接送る（二重書き込み）
const useOutbox = process.env.OUTBOX !== '0'
const pending: Message[] = []
const add = useOutbox ? outbox.add : (m: Message) => pending.push(m)

const flow =
  process.env.SAGA === 'orchestration'
    ? createOrchestration(db, add)
    : createChoreography(add)
const journal = createJournal(db, flow)

const sqlite = createSqliteReports(db)
const reports: ReportRepository = {
  ...sqlite,
  async save(report, alongside) {
    const result = await sqlite.save(report, alongside)
    // 直接送る形だけ、ここで送る。失敗しても操作は成功のまま
    for (const message of pending.splice(0)) {
      await send(message).catch((error: Error) => note(error.message))
    }
    return result
  },
}
if (useOutbox) outbox.startRelay(send)

const service = createReportService(
  reports,
  copies.supervisors,
  journal,
  () => new Date(),
)

const app = new Hono()
const badEvent = { error: '出来事の形が正しくありません' }

// ここから下は、仲介役から届く。利用者向けではない
app.post('/events/payment-completed', async (c) => {
  const event = parsePaymentCompleted(await c.req.json().catch(() => null))
  if (!event) return c.json(badEvent, 400)
  const result = await service.markAsPaid(reportId(event.reportId))
  return result.ok ? c.json(result.value) : c.json({ error: result.error }, 409)
})

app.post('/events/payment-failed', async (c) => {
  const event = parsePaymentFailed(await c.req.json().catch(() => null))
  if (!event) return c.json(badEvent, 400)
  const result = await service.revokeApproval(
    reportId(event.reportId),
    event.reason,
    event.eventId,
  )
  return result.ok ? c.json(result.value) : c.json({ error: result.error }, 409)
})

app.post('/events/employee-changed', async (c) => {
  const event = parseEmployeeChanged(await c.req.json().catch(() => null))
  if (!event) return c.json(badEvent, 400)
  copies.apply(event)
  return c.json({ accepted: true }, 202)
})

app.route('/', createApp(service, createSqliteQueries(db, copies.names)))

listen(app)
