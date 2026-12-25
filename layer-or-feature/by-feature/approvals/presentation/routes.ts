import { Hono } from 'hono'
import { actorOf, failure, unauthorized } from '../../http.js'
import type { ApprovalsService } from '../application/approvals.js'

const reasonOf = (body: unknown): string =>
  typeof body === 'object' &&
  body !== null &&
  'reason' in body &&
  typeof body.reason === 'string'
    ? body.reason
    : ''

export function createApprovalsRoutes(service: ApprovalsService) {
  const app = new Hono()

  app.post('/reports/:id/approve', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.approve(c.req.param('id'), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.post('/reports/:id/reject', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const reason = reasonOf(await c.req.json().catch(() => null))
    const result = await service.reject(c.req.param('id'), actor, reason)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  return app
}
