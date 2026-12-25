// 明細サービス。明細だけを持つ
import { Hono, type Context } from 'hono'
import { createCaller } from '../../../platform/call.js'
import { listen } from '../../../platform/serve.js'

const call = createCaller('item')

const items = new Map<string, number[]>()
const app = new Hono()

// 「提出したあとは明細を変えられない」を守るには、申請サービスに聞くしかない
async function refuse(c: Context, id: string) {
  const report = (await call('report', 'GET', `/reports/${id}`)) as {
    applicantId: string
    status: string
  }
  if (c.req.header('x-user-id') !== report.applicantId) {
    return c.json({ error: '自分の申請ではありません' }, 403)
  }
  if (report.status !== 'draft') {
    return c.json({ error: '明細を変えられるのは下書きだけです' }, 409)
  }
  return undefined
}

app.post('/reports/:id/items', async (c) => {
  const id = c.req.param('id')
  const refused = await refuse(c, id)
  if (refused) return refused
  const { amount } = await c.req.json<{ amount: number }>()
  if (!Number.isSafeInteger(amount) || amount < 1) {
    return c.json({ error: '明細の形が正しくありません' }, 400)
  }
  const list = [...(items.get(id) ?? []), amount]
  items.set(id, list)
  return c.json({ count: list.length }, 201)
})

app.delete('/reports/:id/items/:index', async (c) => {
  const id = c.req.param('id')
  const refused = await refuse(c, id)
  if (refused) return refused
  const index = Number(c.req.param('index'))
  const list = (items.get(id) ?? []).filter((_, i) => i !== index)
  items.set(id, list)
  return c.json({ count: list.length })
})

app.get('/reports/:id/items/summary', (c) => {
  const list = items.get(c.req.param('id')) ?? []
  return c.json({
    count: list.length,
    totalYen: list.reduce((sum, amount) => sum + amount, 0),
  })
})

listen(app)
