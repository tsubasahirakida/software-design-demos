// 通知サービス。頼まれたとおりに届ける。ここではメモリにためるだけ
import { Hono } from 'hono'
import { listen } from '../../platform/serve.js'

const sent: string[] = []
const processed = new Set<string>()
const app = new Hono()

app.post('/events/notification-requested', async (c) => {
  const body: unknown = await c.req.json().catch(() => null)
  if (
    typeof body !== 'object' ||
    body === null ||
    !('messageId' in body) ||
    !('to' in body) ||
    !('message' in body) ||
    typeof body.messageId !== 'string' ||
    typeof body.to !== 'string' ||
    typeof body.message !== 'string'
  ) {
    return c.json({ error: '通知の形が正しくありません' }, 400)
  }
  // 仲介役は同じものを2回届けることがある
  if (!processed.has(body.messageId)) {
    processed.add(body.messageId)
    sent.push(`[通知] ${body.to}へ: ${body.message}`)
  }
  return c.json({ accepted: true }, 202)
})

app.get('/notifications', (c) => c.json(sent))

listen(app)
