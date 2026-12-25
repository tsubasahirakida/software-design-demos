import { err, ok, type Result } from '../../result.js'
import type {
  AddressBook,
  Delivery,
  Notifier,
  SendError,
} from '../notifier-contract.js'

export class MailNotifier implements Notifier {
  readonly #addresses: AddressBook
  readonly #outbox: Delivery[]

  constructor(addresses: AddressBook, outbox: Delivery[]) {
    this.#addresses = addresses
    this.#outbox = outbox
  }

  send(to: string, message: string): Result<undefined, SendError> {
    const address = this.#addresses.get(to)
    if (!address) return err('unreachable')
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
    if (!account) return err('unreachable')
    this.#outbox.push({ to: account, text: message })
    return ok(undefined)
  }
}

const SMS_LIMIT = 70

export class SmsNotifier implements Notifier {
  readonly #numbers: AddressBook
  readonly #outbox: Delivery[]

  constructor(numbers: AddressBook, outbox: Delivery[]) {
    this.#numbers = numbers
    this.#outbox = outbox
  }

  send(to: string, message: string): Result<undefined, SendError> {
    const number = this.#numbers.get(to)
    if (!number) return err('unreachable')
    // 長さの制限は SMS の事情なので、中で分けて送る
    for (let start = 0; start < message.length; start += SMS_LIMIT) {
      const text = message.slice(start, start + SMS_LIMIT)
      this.#outbox.push({ to: number, text })
    }
    return ok(undefined)
  }
}
