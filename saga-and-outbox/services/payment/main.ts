// 支払いサービス。自分の DB を持ち、経費申請の型も API も知らない
import { Hono } from 'hono'
import { openDatabase } from '../../platform/database.js'
import { createOutbox } from '../../platform/outbox.js'
import { createSender } from '../../platform/sender.js'
import { listen } from '../../platform/serve.js'
import { createPaymentApp } from './app.js'
import { createPayments } from './payments.js'
import {
  fromCreatePayment,
  fromReportApproved,
  type PaymentRequest,
} from './requests.js'

const db = openDatabase('payment')
const outbox = createOutbox(db, 'payment_outbox')
const payments = createPayments(db, outbox.add, {
  idempotent: process.env.IDEMPOTENT !== '0',
  rejects: (payeeId) => payeeId === process.env.BANK_REJECTS,
})
outbox.startRelay(createSender('payment'))

const app = new Hono()

function accept(
  path: string,
  parse: (body: unknown) => PaymentRequest | undefined,
) {
  app.post(path, async (c) => {
    const request = parse(await c.req.json().catch(() => null))
    if (!request) return c.json({ error: '依頼の形が正しくありません' }, 400)
    payments.create(request)
    return c.json({ accepted: true }, 202)
  })
}
accept('/events/report-approved', fromReportApproved)
accept('/commands/create-payment', fromCreatePayment)

app.get('/payments', (c) => c.json(payments.list()))
app.route('/', createPaymentApp(payments))

listen(app)
