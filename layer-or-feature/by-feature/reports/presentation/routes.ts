import { Hono } from 'hono'
import { actorOf, failure, unauthorized } from '../../http.js'
import type {
  Category,
  ExpenseItem,
  ReportService as ReportsService,
  Status,
} from '../application/report-service.js'

const CATEGORIES: readonly string[] = [
  'transport',
  'lodging',
  'meeting',
  'other',
]

const STATUS_LABELS: Record<Status, string> = {
  draft: '下書き',
  submitted: '提出済み',
  approved: '承認済み',
  rejected: '差し戻し',
  paid: '支払い済み',
}

// 形の検査だけをする。金額が1円以上かどうかは、ドメイン層が確かめる
function parseItem(body: unknown): ExpenseItem | undefined {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('date' in body) ||
    !('category' in body) ||
    !('amount' in body) ||
    !('memo' in body) ||
    typeof body.date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(body.date) ||
    typeof body.category !== 'string' ||
    !CATEGORIES.includes(body.category) ||
    typeof body.amount !== 'number' ||
    typeof body.memo !== 'string'
  ) {
    return undefined
  }
  return {
    date: body.date,
    category: body.category as Category,
    amount: body.amount,
    memo: body.memo,
  }
}

export function createReportsRoutes(service: ReportsService) {
  const app = new Hono()

  app.post('/reports', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    return c.json(await service.createDraft(actor), 201)
  })

  app.post('/reports/:id/items', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const item = parseItem(await c.req.json().catch(() => null))
    const result = await service.addItem(c.req.param('id'), actor, item)
    return result.ok ? c.json(result.value, 201) : failure(c, result.error)
  })

  app.post('/reports/:id/submit', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.submit(c.req.param('id'), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.post('/reports/:id/reopen', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.reopen(c.req.param('id'), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.get('/reports', async (c) =>
    c.json(
      (await service.list()).map((report) => ({
        ...report,
        status: STATUS_LABELS[report.status],
      })),
    ),
  )

  return app
}
