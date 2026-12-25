// コレオグラフィ：経費申請は、起きたことを知らせるだけ
import type { Message } from '../../../platform/outbox.js'
import type { DomainEvent } from '../domain/model/events.js'
import { toPublished } from '../published.js'
import { notificationMessage } from './notification-message.js'

export function createChoreography(add: (message: Message) => void) {
  return (event: DomainEvent) => {
    add(notificationMessage(event))
    if (event.type === 'ReportApproved') {
      // このあと何をするかは、受け取る側が決める
      const published = toPublished(event)
      add({ topic: published.type, body: published })
    }
  }
}
