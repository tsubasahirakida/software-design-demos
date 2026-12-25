import type { Result } from '../result.js'

export type Delivery = { to: string; text: string }
export type AddressBook = ReadonlyMap<string, string>

export type SendError = 'unreachable'

// Notifier の約束：
// - 届けられたら ok を返し、実際に届ける
// - 届けられない相手には、失敗の結果を返す。例外は投げない
// - 文面の長さは呼ぶ側が気にしない
export interface Notifier {
  send(to: string, message: string): Result<undefined, SendError>
}

export type Subject = { notifier: Notifier; outbox: Delivery[] }

const LONG_MESSAGE = '承認されました。'.repeat(20)

// 約束を、実装に依存しない検査にする。宛先の表には sato だけがある
export const contract: { rule: string; holds: (s: Subject) => boolean }[] = [
  {
    rule: '届けられたら ok を返し、実際に届ける',
    holds: ({ notifier, outbox }) =>
      notifier.send('sato', '承認されました').ok && outbox.length === 1,
  },
  {
    rule: '届けられない相手には、例外を投げず失敗を返す',
    holds: ({ notifier, outbox }) =>
      !notifier.send('tanaka', '承認されました').ok && outbox.length === 0,
  },
  {
    rule: '長い文面でも、例外を投げず全文を届ける',
    holds: ({ notifier, outbox }) =>
      notifier.send('sato', LONG_MESSAGE).ok &&
      outbox.map((delivery) => delivery.text).join('') === LONG_MESSAGE,
  },
]

// 守れていない約束の名前を返す。例外が出た場合も、守れていないと数える
export function violations(create: () => Subject): string[] {
  return contract
    .filter(({ holds }) => {
      try {
        return !holds(create())
      } catch {
        return true
      }
    })
    .map(({ rule }) => rule)
}
