import type { Actor, ReportTransition } from '../../reports/index.js'

export function createPayments(transition: ReportTransition) {
  return {
    pay: (id: string, actor: Actor) =>
      transition(id, (report) => report.pay(actor)),
  }
}

export type PaymentsService = ReturnType<typeof createPayments>
