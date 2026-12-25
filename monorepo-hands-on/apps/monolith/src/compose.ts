import type { DatabaseSync } from 'node:sqlite'
import { Hono } from 'hono'
import { createExpenseModule } from '@demo/expense'
import { createNotification } from '@demo/notification'
import { createOrganization } from '@demo/organization'
import { createPaymentModule } from '@demo/payment'

// モジュールどうしをつなぐ場所。ここも、各モジュールの公開 API だけを使う
export function compose(
  db: DatabaseSync,
  write: (line: string) => void = console.log,
) {
  const organization = createOrganization(db)
  const notification = createNotification(write)
  const expense = createExpenseModule({
    db,
    organization,
    notifier: notification,
    audit: write,
  })
  const payment = createPaymentModule({
    db,
    onCompleted: (event) => expense.markAsPaid(event.reportId),
  })
  expense.onReportApproved((event) => payment.onReportApproved(event))

  const app = new Hono()
  app.route('/', expense.routes)
  app.route('/', payment.routes)
  return { app, expense, payment }
}
