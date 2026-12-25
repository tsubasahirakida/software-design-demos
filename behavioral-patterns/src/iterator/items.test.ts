import { describe, expect, it } from 'vitest'
import { allItems } from './items.js'

describe('allItems', () => {
  it('for...of と同じ仕組みで取り出せる', () => {
    const reports = new Map([
      ['1', { id: '1', items: [{ amount: 1200 }, { amount: 800 }] }],
      ['2', { id: '2', items: [{ amount: 500 }] }],
    ])

    const amounts = [...allItems(reports.values())].map((item) => item.amount)

    expect(amounts).toEqual([1200, 800, 500])
  })
})
