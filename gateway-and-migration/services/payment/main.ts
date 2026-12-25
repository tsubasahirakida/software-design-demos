// 切り出した支払いサービス。自分の DB を持ち、モノリスのコードは import しない
import { Hono } from 'hono'
import { openDatabase } from '../../platform/database.js'
import { createOutbox } from '../../platform/outbox.js'
import { createSender } from '../../platform/sender.js'
import { listen } from '../../platform/serve.js'
import { createPayments } from './payments.js'
import { parseReportApproved } from './report-approved.js'

const ERRORS = {
  not_accounting: { status: 403, message: '支払えるのは経理だけです' },
  not_payable: { status: 409, message: '支払えるのは承認済みだけです' },
} as const

const db = openDatabase('payment')
const outbox = createOutbox(db, 'payment_outbox')
const payments = createPayments(db, ({ reportId, payeeId }) => {
  outbox.add({
    topic: 'payment.completed',
    body: { type: 'payment.completed', version: 1, reportId, payeeId },
  })
})
outbox.startRelay(createSender('payment'))

const app = new Hono()

app.post('/events/report-approved', async (c) => {
  const event = parseReportApproved(await c.req.json().catch(() => null))
  if (!event) return c.json({ error: '出来事の形が正しくありません' }, 400)
  payments.onReportApproved(event)
  return c.json({ accepted: true }, 202)
})

// ここから下の API は、モノリスのときと同じ
app.post('/reports/:id/pay', (c) => {
  if (!c.req.header('x-user-id')) {
    return c.json({ error: 'x-user-id がありません' }, 401)
  }
  const failure = payments.pay(c.req.param('id'), c.req.header('x-role') ?? '')
  if (failure) {
    return c.json({ error: ERRORS[failure].message }, ERRORS[failure].status)
  }
  return c.json({ status: 'paid' })
})

app.get('/payments', (c) => c.json(payments.list()))

listen(app)
