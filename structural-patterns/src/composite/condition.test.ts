import { describe, expect, it } from 'vitest'
import { needsAccounting } from './condition.js'

describe('needsAccounting', () => {
  it.each([
    [{ total: 120_000, categories: ['other'] }, true],
    [{ total: 40_000, categories: ['lodging'] }, true],
    [{ total: 40_000, categories: ['meeting'] }, false],
    [{ total: 20_000, categories: ['lodging'] }, false],
  ])('%o は %s', (report, expected) => {
    expect(needsAccounting.isSatisfiedBy(report)).toBe(expected)
  })
})
