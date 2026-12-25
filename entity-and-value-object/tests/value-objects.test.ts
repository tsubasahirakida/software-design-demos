import { describe, expect, it } from 'vitest'
import {
  ExpenseItem,
  type ExpenseItemData,
} from '../src/domain/model/expense-item.js'
import { ExpenseReport } from '../src/domain/model/expense-report.js'
import { employeeId, reportId } from '../src/domain/model/ids.js'
import { Money } from '../src/domain/model/money.js'

const data: ExpenseItemData = {
  date: '2026-12-01',
  category: 'transport',
  amount: 1200,
  memo: '客先への往復',
}

function item(input: ExpenseItemData = data): ExpenseItem {
  const result = ExpenseItem.create(input)
  if (!result.ok) throw new Error(result.error)
  return result.value
}

describe('Money', () => {
  it('1円以上の整数でなければ作れない', () => {
    for (const yen of [0, -1, 1.5, Number.NaN, 2 ** 53]) {
      expect(Money.of(yen)).toEqual({ ok: false, error: 'invalid_amount' })
    }
  })

  it('足すと新しい値になり、元の値は変わらない', () => {
    const price = item().amount
    const doubled = price.add(price)
    expect([price.yen, doubled.yen]).toEqual([1200, 2400])
  })
})

describe('値オブジェクトは属性で比べる', () => {
  it('属性がすべて同じ明細は等しい', () => {
    expect(item().equals(item())).toBe(true)
  })

  it('1つでも違えば等しくない', () => {
    expect(item().equals(item({ ...data, amount: 1201 }))).toBe(false)
  })
})

describe('エンティティは ID で比べる', () => {
  const sato = employeeId('sato')

  it('中身が違っても、ID が同じなら同じ申請', () => {
    const empty = ExpenseReport.create(reportId('1'), sato)
    const filled = ExpenseReport.create(reportId('1'), sato)
    filled.addItem({ userId: sato, role: 'applicant' }, item())
    expect(empty.equals(filled)).toBe(true)
  })

  it('中身が同じでも、ID が違えば別の申請', () => {
    const first = ExpenseReport.create(reportId('1'), sato)
    const second = ExpenseReport.create(reportId('2'), sato)
    expect(first.equals(second)).toBe(false)
  })
})

describe('型で取り違えを防ぐ', () => {
  it('申請の ID と社員の ID は入れ替えられない', () => {
    const create = () =>
      // @ts-expect-error 引数の順番が逆
      ExpenseReport.create(employeeId('sato'), reportId('1'))
    expect(create).not.toThrow()
  })

  it('同じ形を手で書いても、値オブジェクトにはならない', () => {
    // @ts-expect-error # 付きのフィールドがない
    const fake: Money = { yen: -1, add: () => Money.zero, equals: () => true }
    expect(fake.yen).toBe(-1)
  })
})
