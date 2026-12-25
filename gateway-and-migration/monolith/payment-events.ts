// 切り出した支払いサービスから、完了の知らせを受ける（段階1と2で使う）
import { Hono } from 'hono'
import type { ExpenseModule } from './modules/expense/index.js'

export function createPaymentEvents(expense: ExpenseModule) {
  const app = new Hono()

  app.post('/events/payment-completed', async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    if (
      typeof body !== 'object' ||
      body === null ||
      !('type' in body) ||
      !('reportId' in body) ||
      body.type !== 'payment.completed' ||
      typeof body.reportId !== 'string'
    ) {
      return c.json({ error: '出来事の形が正しくありません' }, 400)
    }
    await expense.markAsPaid(body.reportId)
    return c.json({ accepted: true }, 202)
  })

  return app
}
