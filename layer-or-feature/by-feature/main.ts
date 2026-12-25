import { Hono } from 'hono'
import { createApprovalsModule } from './approvals/index.js'
import { consoleNotifier } from './notifications/index.js'
import { createPaymentsModule } from './payments/index.js'
import { createReportsModule } from './reports/index.js'

export function buildApp() {
  const reports = createReportsModule(consoleNotifier)
  const app = new Hono()
  app.route('/', reports.routes)
  app.route('/', createApprovalsModule(reports.transition))
  app.route('/', createPaymentsModule(reports.transition))
  return app
}
