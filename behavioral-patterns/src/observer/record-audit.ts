// あとから足した受ける側
import type { Listener } from './events.js'

export const recordAudit =
  (log: (line: string) => void): Listener =>
  (event) =>
    log(`[監査] 申請 ${event.reportId} が承認された`)
