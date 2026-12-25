import { expect, it } from 'vitest'
import { fitsMonthlyLimit } from '../src/monthly-limit.js'

it('同じ申請者・同じ月だけを集計し、上限ちょうどまで受け付ける', () => {
  const existing = [
    { applicantId: 'sato', month: '2026-12', total: 400_000 },
    { applicantId: 'sato', month: '2026-11', total: 200_000 },
    { applicantId: 'suzuki', month: '2026-12', total: 200_000 },
  ]
  expect(fitsMonthlyLimit('sato', '2026-12', existing, 100_000)).toBe(true)
  expect(fitsMonthlyLimit('sato', '2026-12', existing, 100_001)).toBe(false)
})
