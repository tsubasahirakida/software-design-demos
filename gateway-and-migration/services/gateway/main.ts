// API Gateway：クライアントが知る入口は、ここだけ
import { Hono } from 'hono'
import { listen } from '../../platform/serve.js'
import { detail } from './detail.js'
import { forwardTo, type Upstream } from './forward.js'

// 支払いの行き先。移行のあいだ、ここを切り替える
const payment: Upstream =
  process.env.PAYMENT_UPSTREAM === 'payment' ? 'payment' : 'monolith'

const app = new Hono()

// 上から順に当てはめる。ここにないパス（/events/* など）は外に出さない
app.post('/reports/:id/pay', forwardTo(payment))
app.get('/payments', forwardTo(payment))
app.get('/reports/:id/detail', detail(payment))
app.all('/reports/*', forwardTo('monolith'))

listen(app)
