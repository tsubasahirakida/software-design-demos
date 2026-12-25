// 受け手を1つ足した版。src のほかのファイルは変えない
import { createAuditLog } from '../src/audit/audit-log.js'
import { compose } from '../src/compose.js'
import { createMemoryReports } from '../src/infrastructure/memory-reports.js'

export function buildApp(write: (line: string) => void = console.log) {
  const { app, events } = compose(createMemoryReports())
  const record = createAuditLog(write)
  events.subscribe('ReportSubmitted', record)
  events.subscribe('ReportApproved', record)
  return app
}
