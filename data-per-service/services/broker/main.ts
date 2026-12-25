// 小さな仲介役（ブローカー）。預かったメッセージを、購読者に届けるまで送り直す。
// 仕組みを見るための最小の版。メモリだけなので、止めると中身は消える
import { Hono } from 'hono'
import { createCaller } from '../../platform/call.js'
import { listen } from '../../platform/serve.js'

type Subscription = { service: string; path: string }

type Delivery = Subscription & {
  topic: string
  message: unknown
  sending: boolean
}

// どのトピックを誰に届けるか。起動役が渡す
const subscriptions = JSON.parse(process.env.SUBSCRIPTIONS ?? '{}') as Record<
  string,
  Subscription[]
>
const interval = Number(process.env.BROKER_INTERVAL_MS ?? 100)
const call = createCaller('broker', 1000)
let queue: Delivery[] = []

async function deliver(delivery: Delivery) {
  delivery.sending = true
  try {
    await call(delivery.service, 'POST', delivery.path, delivery.message)
    // 2xx が返ったら、届いたものとして消す
    queue = queue.filter((d) => d !== delivery)
  } catch {
    // 失敗したら残して、次の回で送り直す
    delivery.sending = false
  }
}

setInterval(() => {
  for (const delivery of queue) {
    if (!delivery.sending) void deliver(delivery)
  }
}, interval)

const app = new Hono()

app.post('/topics/:topic/messages', async (c) => {
  const topic = c.req.param('topic')
  const message: unknown = await c.req.json()
  for (const subscription of subscriptions[topic] ?? []) {
    queue.push({ ...subscription, topic, message, sending: false })
  }
  // 預かっただけで、まだ届いていない
  return c.json({ accepted: true }, 202)
})

app.get('/_queue', (c) =>
  c.json(queue.map(({ topic, service }) => ({ topic, service }))),
)

listen(app)
