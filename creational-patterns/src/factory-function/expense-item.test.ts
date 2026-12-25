import { describe, expect, it } from 'vitest'
import { err } from '../result.js'
import { ExpenseItem, type ItemInput } from './expense-item.js'

const input: ItemInput = {
  date: '2026-12-01',
  category: 'lodging',
  amount: 12_000,
  memo: '出張',
}

describe('ExpenseItem.create', () => {
  it('正しい入力から明細を作る', () => {
    const result = ExpenseItem.create(input)
    expect(result.ok && result.value.amount).toBe(12_000)
  })

  it('不正な入力は、理由を返す', () => {
    expect(ExpenseItem.create({ ...input, amount: 0 })).toEqual(
      err('invalid_amount'),
    )
    expect(ExpenseItem.create({ ...input, category: 'food' })).toEqual(
      err('unknown_category'),
    )
    expect(ExpenseItem.create({ ...input, date: '12/1' })).toEqual(
      err('invalid_date'),
    )
  })

  it('create を通らない値は、型検査で代入できない', () => {
    // @ts-expect-error 同じ名前の項目があっても、#amount がない
    const bad: ExpenseItem = {
      date: '',
      category: 'other',
      amount: -1,
      memo: '',
    }
    const created = ExpenseItem.create(input)
    if (!created.ok) throw new Error(created.error)
    // @ts-expect-error スプレッドで写した値にも、#amount がない
    const copied: ExpenseItem = { ...created.value, amount: 0 }

    expect([bad.amount, copied.amount]).toEqual([-1, 0])
  })
})
