import { Hono } from 'hono'
import { actorOf, failure, unauthorized } from '../../http.js'
import type { PaymentsService } from '../application/payments.js'

export function createPaymentsRoutes(service: PaymentsService) {
  const app = new Hono()

  app.post('/reports/:id/pay', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.pay(c.req.param('id'), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  return app
}
