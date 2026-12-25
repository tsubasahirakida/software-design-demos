import { describe, expect, it } from 'vitest'

export type Subject = {
  needsAccounting(amount: number): boolean
  approvedMessage(amount: number): string
}

// 承認の規程を決める人たちと、総務が期待している動き
export function spec(name: string, subject: Subject): void {
  describe(name, () => {
    it('承認: 10万円から経理の承認が要る', () => {
      expect(subject.needsAccounting(99_999)).toBe(false)
      expect(subject.needsAccounting(100_000)).toBe(true)
    })

    it('通知: 金額をそのまま書く', () => {
      expect(subject.approvedMessage(99_999)).toBe(
        '申請 1（99,999円）が承認されました',
      )
    })
  })
}
