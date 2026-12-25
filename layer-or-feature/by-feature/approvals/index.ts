import { createApprovals } from './application/approvals.js'
import { createApprovalsRoutes } from './presentation/routes.js'
import type { ReportTransition } from '../reports/index.js'

export const createApprovalsModule = (transition: ReportTransition) =>
  createApprovalsRoutes(createApprovals(transition))
