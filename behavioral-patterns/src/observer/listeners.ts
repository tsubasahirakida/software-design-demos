// 受ける側。出来事の形だけを知っている
import type { Listener } from './events.js'

type Log = (line: string) => void

export const notifyApplicant =
  (log: Log): Listener =>
  (event) =>
    log(`[通知] ${event.applicantId} さんへ: 申請 ${event.reportId} が承認`)

export const requestPayment =
  (log: Log): Listener =>
  (event) =>
    log(`[支払い依頼] 申請 ${event.reportId}: ${event.total} 円`)
