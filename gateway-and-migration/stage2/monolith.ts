// 段階2：モノリスから支払いモジュールを外した
import { Hono } from 'hono'
import { openDatabase } from '../platform/database.js'
import { createOutbox } from '../platform/outbox.js'
import { createSender } from '../platform/sender.js'
import { listen } from '../platform/serve.js'
import { createExpense } from '../monolith/create-expense.js'
import { createPaymentEvents } from '../monolith/payment-events.js'

const db = openDatabase('monolith')
const outbox = createOutbox(db, 'expense_outbox')
const expense = createExpense(db, (event) =>
  outbox.add({ topic: event.type, body: event }),
)
outbox.startRelay(createSender('monolith'))

const app = new Hono()
app.route('/', expense.routes)
app.route('/', createPaymentEvents(expense))
listen(app)
