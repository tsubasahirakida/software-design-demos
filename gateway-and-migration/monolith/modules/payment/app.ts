import { Hono } from 'hono'
import type { Payments } from './payments.js'

const ERRORS = {
  not_accounting: { status: 403, message: '支払えるのは経理だけです' },
  not_payable: { status: 409, message: '支払えるのは承認済みだけです' },
} as const

// 支払いの API は、支払いのコンテキストが受ける。応答は前の章と同じ
export function createPaymentApp(payments: Payments) {
  const app = new Hono()

  app.post('/reports/:id/pay', async (c) => {
    if (!c.req.header('x-user-id')) {
      return c.json({ error: 'x-user-id がありません' }, 401)
    }
    const failure = await payments.pay(
      c.req.param('id'),
      c.req.header('x-role') ?? '',
    )
    if (failure) {
      return c.json({ error: ERRORS[failure].message }, ERRORS[failure].status)
    }
    return c.json({ status: 'paid' })
  })

  app.get('/payments', (c) => c.json(payments.list()))

  return app
}
