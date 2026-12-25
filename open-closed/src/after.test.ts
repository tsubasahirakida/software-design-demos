import { describe, expect, it } from 'vitest'
import { checkLimit } from './after-with-training/check-limit.js'
import { labelOf } from './after-with-training/label.js'
import { summarize } from './after-with-training/monthly-summary.js'
import { canEditItems } from './by-operation/can-edit-items.js'
import { nextActor } from './by-operation/next-actor.js'
import { statusLabel } from './by-operation/status-label.js'
import { err, ok } from './result.js'

describe('定義を1つ足した版', () => {
  it('上限、表示名、集計がそろって増える', () => {
    expect(checkLimit('training', 50_000)).toEqual(ok(50_000))
    expect(checkLimit('training', 50_001)).toEqual(err('over_limit'))
    expect(labelOf('training')).toBe('研修費')
    const items = [{ category: 'training' as const, amount: 30_000 }]
    expect(summarize(items)).toEqual({ 教育研修費: 30_000 })
  })
})

describe('状態に対する操作', () => {
  it('状態ごとの結果を返す', () => {
    expect(statusLabel('submitted')).toBe('提出済み')
    expect(nextActor('submitted')).toBe('上長')
    expect(canEditItems('submitted')).toBe(false)
  })
})
