import { describe, expect, it } from 'vitest'
import { ExpenseReport } from './immutable-class.js'

describe('不変のクラス', () => {
  it('承認は新しい値を返し、元の値は変わらない', () => {
    const before = ExpenseReport.submitted('sato')
    const result = before.approve({ userId: 'suzuki', role: 'manager' })

    expect(before.status).toBe('submitted')
    expect(result.ok && result.value.status).toBe('approved')
  })
})

describe('readonly の効く範囲', () => {
  type Report = Readonly<{ items: { amount: number }[] }>
  type Item = { amount: number }
  // 配列と中の要素にも、それぞれ指定する
  type DeepReport = Readonly<{ items: readonly Readonly<Item>[] }>

  it('Readonly は1段だけ。入れ子は書き換えられる', () => {
    const report: Report = { items: [{ amount: 1200 }] }
    // report.items = [] は型エラーになるが、次の2行は通る
    report.items.push({ amount: 800 })
    for (const item of report.items) item.amount = 0

    expect(report.items).toEqual([{ amount: 0 }, { amount: 0 }])
  })

  it('readonly でない型に代入すると、書き換えられる', () => {
    const frozen: Readonly<{ status: string }> = { status: 'submitted' }
    const writable: { status: string } = frozen
    writable.status = 'approved'

    expect(frozen.status).toBe('approved')
  })

  it('入れ子まで指定すると型エラーになる。実行時は止まらない', () => {
    const report: DeepReport = { items: [{ amount: 1200 }] }
    // as const は、リテラルの中まで readonly にする
    const sample = { items: [{ amount: 1200 }] } as const

    for (const item of report.items) {
      // @ts-expect-error 要素にも Readonly を付けたので、再代入できない
      item.amount = 0
    }
    // @ts-expect-error as const の中の amount は書き換えられない
    sample.items[0].amount = 0

    expect(report.items).toEqual([{ amount: 0 }])
    expect(sample.items[0].amount).toBe(0)
  })
})
