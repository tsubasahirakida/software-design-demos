import type { Money } from './money.js'

// この金額以上の申請は、経理の承認も要る
export class ApprovalThreshold {
  static readonly accounting = new ApprovalThreshold(100_000)

  readonly #yen: number

  private constructor(yen: number) {
    this.#yen = yen
  }

  isReachedBy(total: Money): boolean {
    return total.yen >= this.#yen
  }
}
