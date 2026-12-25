import * as after from './after/notifier.js'
import type { Delivery, Subject } from './notifier-contract.js'
import * as typesOnly from './types-only/notifier.js'

const book = new Map([['sato', 'address-of-sato']])

type Implementations = typeof after | typeof typesOnly

// 同じ検査にかけるために、3つの実装を同じ形で作る
function subjects(implementations: Implementations): [string, () => Subject][] {
  const { MailNotifier, ChatNotifier, SmsNotifier } = implementations
  return Object.entries({ MailNotifier, ChatNotifier, SmsNotifier }).map(
    ([name, Notifier]) => [
      name,
      () => {
        const outbox: Delivery[] = []
        return { notifier: new Notifier(book, outbox), outbox }
      },
    ],
  )
}

export const afterSubjects = subjects(after)
export const typesOnlySubjects = subjects(typesOnly)
