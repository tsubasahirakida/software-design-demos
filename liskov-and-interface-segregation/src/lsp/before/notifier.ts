export interface Notifier {
  send(to: string, message: string): void
}

export type Delivery = { to: string; text: string }
// 利用者の id から、宛先（アドレスや電話番号）を引く表
export type AddressBook = ReadonlyMap<string, string>

export class MailNotifier implements Notifier {
  readonly #addresses: AddressBook
  readonly #outbox: Delivery[]

  constructor(addresses: AddressBook, outbox: Delivery[]) {
    this.#addresses = addresses
    this.#outbox = outbox
  }

  send(to: string, message: string): void {
    const address = this.#addresses.get(to)
    if (!address) throw new Error(`宛先がありません: ${to}`)
    this.#outbox.push({ to: address, text: message })
  }
}

export class ChatNotifier implements Notifier {
  readonly #accounts: AddressBook
  readonly #outbox: Delivery[]

  constructor(accounts: AddressBook, outbox: Delivery[]) {
    this.#accounts = accounts
    this.#outbox = outbox
  }

  hasAccount(to: string): boolean {
    return this.#accounts.has(to)
  }

  send(to: string, message: string): void {
    const account = this.#accounts.get(to)
    // アカウントがなければ、何もしないで戻る
    if (!account) return
    this.#outbox.push({ to: account, text: message })
  }
}

export const SMS_LIMIT = 70

export class SmsNotifier implements Notifier {
  readonly #numbers: AddressBook
  readonly #outbox: Delivery[]

  constructor(numbers: AddressBook, outbox: Delivery[]) {
    this.#numbers = numbers
    this.#outbox = outbox
  }

  send(to: string, message: string): void {
    const number = this.#numbers.get(to)
    if (!number) throw new Error(`宛先がありません: ${to}`)
    if (message.length > SMS_LIMIT) throw new Error('本文が長すぎます')
    this.#outbox.push({ to: number, text: message })
  }
}
