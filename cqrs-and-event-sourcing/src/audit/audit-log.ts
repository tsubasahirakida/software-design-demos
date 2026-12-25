// あとから足す受け手：起きた出来事を監査の記録に残す
import type { DomainEvent } from '../domain/model/events.js'

export function createAuditLog(write: (line: string) => void) {
  return (event: DomainEvent) =>
    write(`[監査] ${event.type} 申請 ${event.reportId}`)
}
