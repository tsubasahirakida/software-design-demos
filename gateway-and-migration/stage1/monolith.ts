// 段階1：支払いを別のサービスに出した。モジュールは戻せるように残す
import { Hono } from 'hono'
import { openDatabase } from '../platform/database.js'
import { createOutbox } from '../platform/outbox.js'
import { createSender } from '../platform/sender.js'
import { listen } from '../platform/serve.js'
import { createExpense } from '../monolith/create-expense.js'
import { createPaymentModule } from '../monolith/modules/payment/index.js'
import { createPaymentEvents } from '../monolith/payment-events.js'

const db = openDatabase('monolith')
const outbox = createOutbox(db, 'expense_outbox')
// 承認の知らせは、関数呼び出しではなく Outbox に積む
const expense = createExpense(db, (event) =>
  outbox.add({ topic: event.type, body: event }),
)
// 振り分けを戻したときのために残す。承認の知らせはつながない
const payment = createPaymentModule({
  db,
  onCompleted: (event) => expense.markAsPaid(event.reportId),
})
outbox.startRelay(createSender('monolith'))

const app = new Hono()
app.route('/', expense.routes)
app.route('/', payment.routes)
app.route('/', createPaymentEvents(expense))
listen(app)
