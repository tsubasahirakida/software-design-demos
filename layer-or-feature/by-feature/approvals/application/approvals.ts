import type { Actor, ReportTransition } from '../../reports/index.js'

export function createApprovals(transition: ReportTransition) {
  return {
    approve: (id: string, actor: Actor) =>
      transition(id, (report) => report.approve(actor)),
    reject: (id: string, actor: Actor, reason: string) =>
      transition(id, (report) => report.reject(actor, reason)),
  }
}

export type ApprovalsService = ReturnType<typeof createApprovals>
