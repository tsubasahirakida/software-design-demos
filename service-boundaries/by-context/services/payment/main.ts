// 支払いサービス。自分の DB を持ち、経費申請の型は知らない
import { Hono } from 'hono'
import { DatabaseSync } from 'node:sqlite'
import { createCaller } from '../../../platform/call.js'
import { listen } from '../../../platform/serve.js'
import { createPaymentApp } from './app.js'
import { createPayments } from './payments.js'
import { parseReportApproved } from './report-approved.js'

const call = createCaller('payment')
const payments = createPayments(new DatabaseSync(':memory:'), async (e) => {
  // 振込の結果を、経費申請に HTTP で知らせる
  await call('expense', 'POST', `/reports/${e.reportId}/mark-paid`)
})

const app = new Hono()

app.post('/payment-requests', async (c) => {
  const event = parseReportApproved(await c.req.json().catch(() => null))
  if (!event) return c.json({ error: '出来事の形が正しくありません' }, 400)
  payments.onReportApproved(event)
  return c.json({ accepted: true }, 202)
})

app.get('/payments', (c) => c.json(payments.list()))
app.route('/', createPaymentApp(payments))

listen(app)
