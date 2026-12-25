// 組み立て：誰が受け取るかは、ここで決める
import { createApprovedEvents } from './events.js'
import { notifyApplicant, requestPayment } from './listeners.js'
import { recordAudit } from './record-audit.js'

export function compose(log: (line: string) => void) {
  const events = createApprovedEvents()
  events.subscribe(notifyApplicant(log))
  events.subscribe(requestPayment(log))
  events.subscribe(recordAudit(log))
  return events
}
