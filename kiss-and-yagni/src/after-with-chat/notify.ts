import { chatNotifier, mailNotifier, type Notifier } from './notifier.js'

const notifiers: Notifier[] = [mailNotifier, chatNotifier]

export function notifyApproved(applicantId: string, reportId: string): void {
  const message = `申請 ${reportId} が承認されました`
  for (const notifier of notifiers) notifier.send(applicantId, message)
}
