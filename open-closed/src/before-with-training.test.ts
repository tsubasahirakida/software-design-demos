import { describe, expect, it } from 'vitest'
import { checkLimit } from './before-with-training/check-limit.js'
import { labelOf } from './before-with-training/label.js'
import { summarize } from './before-with-training/monthly-summary.js'
import { err } from './result.js'

describe('研修費を足して、表示名を直し忘れた版', () => {
  it('研修費の上限は効く', () => {
    expect(checkLimit('training', 60_000)).toEqual(err('over_limit'))
  })

  it('研修費は教育研修費に集計される', () => {
    const items = [{ category: 'training' as const, amount: 30_000 }]
    expect(summarize(items)).toEqual({ 教育研修費: 30_000 })
  })

  // 直し忘れ。型検査もほかのテストも通り、画面には「その他」と出る
  it('研修費の表示名が「その他」になる', () => {
    expect(labelOf('training')).toBe('その他')
  })
})
