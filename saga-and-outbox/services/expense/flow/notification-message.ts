// 通知サービスへの依頼の形
import type { Message } from '../../../platform/outbox.js'
import { notificationOf } from '../application/notify.js'
import type { DomainEvent } from '../domain/model/events.js'

export function notificationMessage(event: DomainEvent): Message {
  return {
    topic: 'notification.requested',
    // 出来事から決まる ID なので、送り直しても同じになる
    body: { messageId: `${event.eventId}/notify`, ...notificationOf(event) },
  }
}
