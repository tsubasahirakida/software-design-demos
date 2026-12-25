import type { DomainEvent, EventOf } from '../domain/model/events.js'
import type { EventPublisher } from '../domain/services/ports.js'

type Handler = (event: DomainEvent) => void | Promise<void>

export type Dispatcher = EventPublisher & {
  subscribe<Type extends DomainEvent['type']>(
    type: Type,
    handler: (event: EventOf<Type>) => void | Promise<void>,
  ): void
}

// 同じプロセスの中で、出来事の名前ごとの受け手を順に呼ぶ
export function createDispatcher(
  onError: (event: DomainEvent, error: unknown) => void = (event, error) =>
    console.error(`[受け手の失敗] ${event.type}: ${String(error)}`),
): Dispatcher {
  const handlers = new Map<DomainEvent['type'], Handler[]>()

  return {
    subscribe(type, handler) {
      const list = handlers.get(type) ?? []
      // type で引いた受け手には、その type の出来事だけを渡す
      list.push(handler as Handler)
      handlers.set(type, list)
    },
    async publish(events) {
      for (const event of events) {
        for (const handler of handlers.get(event.type) ?? []) {
          // 受け手が失敗しても、ほかの受け手と元の操作は続ける
          try {
            await handler(event)
          } catch (error) {
            onError(event, error)
          }
        }
      }
    },
  }
}
