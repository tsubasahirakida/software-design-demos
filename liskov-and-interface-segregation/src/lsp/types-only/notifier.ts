import { ok, type Result } from '../../result.js'
import type {
  AddressBook,
  Delivery,
  Notifier,
  SendError,
} from '../notifier-contract.js'

// 戻り値の型だけを合わせた版。振る舞いは before のまま
// （宛先がなければ例外、チャットは黙って戻る、長い SMS は例外）
export class MailNotifier implements Notifier {
  readonly #addresses: AddressBook
  readonly #outbox: Delivery[]

  constructor(addresses: AddressBook, outbox: Delivery[]) {
    this.#addresses = addresses
    this.#outbox = outbox
  }

  send(to: string, message: string): Result<undefined, SendError> {
    const address = this.#addresses.get(to)
    if (!address) throw new Error(`宛先がありません: ${to}`)
    this.#outbox.push({ to: address, text: message })
    return ok(undefined)
  }
}

export class ChatNotifier implements Notifier {
  readonly #accounts: AddressBook
  readonly #outbox: Delivery[]

  constructor(accounts: AddressBook, outbox: Delivery[]) {
    this.#accounts = accounts
    this.#outbox = outbox
  }

  send(to: string, message: string): Result<undefined, SendError> {
    const account = this.#accounts.get(to)
    // 型は通る。届けていないのに ok を返している
    if (!account) return ok(undefined)
    this.#outbox.push({ to: account, text: message })
    return ok(undefined)
  }
}

export class SmsNotifier implements Notifier {
  readonly #numbers: AddressBook
  readonly #outbox: Delivery[]

  constructor(numbers: AddressBook, outbox: Delivery[]) {
    this.#numbers = numbers
    this.#outbox = outbox
  }

  send(to: string, message: string): Result<undefined, SendError> {
    const number = this.#numbers.get(to)
    if (!number) throw new Error(`宛先がありません: ${to}`)
    // 型は通る。長い文面では例外を投げる
    if (message.length > 70) throw new Error('本文が長すぎます')
    this.#outbox.push({ to: number, text: message })
    return ok(undefined)
  }
}
