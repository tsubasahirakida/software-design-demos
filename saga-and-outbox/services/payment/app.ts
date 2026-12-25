import { Hono } from 'hono'
import type { Payments } from './payments.js'

const ERRORS = {
  not_accounting: { status: 403, message: '支払えるのは経理だけです' },
  not_payable: { status: 409, message: '支払えるのは承認済みだけです' },
} as const

// 支払いの API は、支払いのコンテキストが受ける
export function createPaymentApp(payments: Payments) {
  const app = new Hono()

  app.post('/reports/:id/pay', (c) => {
    if (!c.req.header('x-user-id')) {
      return c.json({ error: 'x-user-id がありません' }, 401)
    }
    const result = payments.pay(c.req.param('id'), c.req.header('x-role') ?? '')
    if ('failure' in result) {
      const { status, message } = ERRORS[result.failure]
      return c.json({ error: message }, status)
    }
    return c.json({ status: result.status === 'completed' ? 'paid' : 'failed' })
  })

  return app
}
