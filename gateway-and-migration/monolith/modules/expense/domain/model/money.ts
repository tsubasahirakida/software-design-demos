import { err, ok, type Result } from './result.js'

// 円の整数。作ったあとは変わらない
export class Money {
  readonly #yen: number

  private constructor(yen: number) {
    this.#yen = yen
  }

  // 合計の始まりに使う 0 円。of では 0 円を作れない
  static readonly zero = new Money(0)

  static of(yen: number): Result<Money, 'invalid_amount'> {
    if (!Number.isSafeInteger(yen) || yen < 1) return err('invalid_amount')
    return ok(new Money(yen))
  }

  get yen(): number {
    return this.#yen
  }

  add(other: Money): Money {
    const sum = this.#yen + other.#yen
    if (!Number.isSafeInteger(sum)) {
      throw new RangeError('金額の合計が安全な整数の範囲を超えました')
    }
    return new Money(sum)
  }

  equals(other: Money): boolean {
    return this.#yen === other.#yen
  }
}
