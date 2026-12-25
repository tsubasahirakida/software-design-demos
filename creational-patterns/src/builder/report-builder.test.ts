import { describe, expect, it } from 'vitest'
import { aReport } from './report-builder.js'

describe('aReport', () => {
  it('提出済みの申請を組み立てる', () => {
    const report = aReport().withItem({ amount: 120_000 }).submitted().build()

    expect(report.status).toBe('submitted')
    expect(report.items[0]?.amount).toBe(120_000)
  })

  it('明細がないと、提出済みにできない', () => {
    expect(() => aReport().submitted()).toThrow('withItem のあとに')
  })
})
