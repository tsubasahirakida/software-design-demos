// 支払いサービス。自分の DB を持ち、経費申請の型も API も知らない
import { Hono } from 'hono'
import { createCaller } from '../../platform/call.js'
import { openDatabase } from '../../platform/database.js'
import { listen } from '../../platform/serve.js'
import { createPaymentApp } from './app.js'
import { createPayments } from './payments.js'
import { parseReportApproved } from './report-approved.js'

const call = createCaller('payment', 1000)
const payments = createPayments(
  openDatabase('payment'),
  async ({ reportId, payeeId }) => {
    // 経費申請を呼ばずに、起きたことを仲介役に預ける
    await call('broker', 'POST', '/topics/payment.completed/messages', {
      type: 'payment.completed',
      version: 1,
      eventId: `payment/${reportId}/completed`,
      reportId,
      payeeId,
    })
  },
  { idempotent: process.env.IDEMPOTENT !== '0' },
)

// わざと壊すためのスイッチ。処理したあと、応答を返さない回数
const fault = { loseResponses: 0 }

const app = new Hono()

app.post('/_fault', async (c) => {
  Object.assign(fault, await c.req.json())
  return c.json(fault)
})

app.post('/events/report-approved', async (c) => {
  const event = parseReportApproved(await c.req.json().catch(() => null))
  if (!event) return c.json({ error: '出来事の形が正しくありません' }, 400)
  payments.onReportApproved(event)
  if (fault.loseResponses > 0) {
    fault.loseResponses--
    // 支払いは作ったのに、応答が呼び出し元に届かない
    await new Promise<never>(() => {})
  }
  return c.json({ accepted: true }, 202)
})

app.get('/payments', (c) => c.json(payments.list()))
app.route('/', createPaymentApp(payments))

listen(app)
