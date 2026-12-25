// Decorator をクラスで書いた版。同じインターフェースを実装し、中身を持つ
import type { Notifier } from '../notifier.js'

export class LoggingNotifier implements Notifier {
  readonly #inner: Notifier
  readonly #log: (line: string) => void

  constructor(inner: Notifier, log: (line: string) => void) {
    this.#inner = inner
    this.#log = log
  }

  send(to: string, message: string): void {
    this.#log(`送信を開始: ${to}`)
    this.#inner.send(to, message)
    this.#log(`送信に成功: ${to}`)
  }
}

export class RetryNotifier implements Notifier {
  readonly #inner: Notifier
  readonly #attempts: number

  constructor(inner: Notifier, attempts: number) {
    this.#inner = inner
    this.#attempts = attempts
  }

  send(to: string, message: string): void {
    for (let attempt = 1; ; attempt += 1) {
      try {
        this.#inner.send(to, message)
        return
      } catch (error) {
        if (attempt >= this.#attempts) throw error
      }
    }
  }
}
