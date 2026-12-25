// 段階0：第37章のモジュラーモノリスのまま。前に Gateway を置いただけ
import { Hono } from 'hono'
import { openDatabase } from '../platform/database.js'
import { listen } from '../platform/serve.js'
import { createExpense } from '../monolith/create-expense.js'
import { createPaymentModule } from '../monolith/modules/payment/index.js'

const db = openDatabase('monolith')
const expense = createExpense(db)
const payment = createPaymentModule({
  db,
  onCompleted: (event) => expense.markAsPaid(event.reportId),
})
expense.onReportApproved((event) => payment.onReportApproved(event))

const app = new Hono()
app.route('/', expense.routes)
app.route('/', payment.routes)
listen(app)
