import { createPayments } from './application/payments.js'
import { createPaymentsRoutes } from './presentation/routes.js'
import type { ReportTransition } from '../reports/index.js'

export const createPaymentsModule = (transition: ReportTransition) =>
  createPaymentsRoutes(createPayments(transition))
