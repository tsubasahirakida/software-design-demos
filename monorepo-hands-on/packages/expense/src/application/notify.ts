import type { EventOf } from '../domain/model/events.js'
import type { Notifier } from '../domain/services/ports.js'

// 出来事を受けて、誰に何を知らせるかを決める
export function createNotifications(notifier: Notifier) {
  return {
    submitted: (e: EventOf<'ReportSubmitted'>) =>
      notifier.send('上長', `申請 ${e.reportId} が提出されました`),
    forwarded: (e: EventOf<'ReportForwardedToAccounting'>) =>
      notifier.send('経理', `申請 ${e.reportId} の承認をお願いします`),
    approved: (e: EventOf<'ReportApproved'>) =>
      notifier.send(
        `${e.applicantId} さん`,
        `申請 ${e.reportId} が承認されました`,
      ),
    rejected: (e: EventOf<'ReportRejected'>) =>
      notifier.send(
        `${e.applicantId} さん`,
        `申請 ${e.reportId} が差し戻されました（${e.reason}）`,
      ),
    paid: (e: EventOf<'ReportPaid'>) =>
      notifier.send(
        `${e.applicantId} さん`,
        `申請 ${e.reportId} が支払われました`,
      ),
  }
}
