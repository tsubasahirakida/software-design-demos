import { describe, expect, it } from 'vitest'
import { deepCopy, shallowCopy, TemplateReport, type Draft } from './copy.js'

const original = (): Draft => ({
  applicantId: 'sato',
  items: [{ date: '2026-11-01', amount: 1200, memo: '交通費' }],
})

describe('写し方の違い', () => {
  it('スプレッドは、入れ子を共有する', () => {
    const source = original()
    shallowCopy(source).items[0]!.amount = 0
    expect(source.items[0]?.amount).toBe(0)
  })

  it('structuredClone は、入れ子まで写す', () => {
    const source = original()
    deepCopy(source).items[0]!.amount = 0
    expect(source.items[0]?.amount).toBe(1200)
  })

  it('structuredClone は、クラスのメソッドを写さない', () => {
    const copy = structuredClone(new TemplateReport(original().items))
    expect(copy).not.toBeInstanceOf(TemplateReport)
    expect('total' in copy).toBe(false)
  })
})
