import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checkReject } from './mixed/check-reject.js'
import { reject as rejectMixed, reports } from './mixed/reject-mixed.js'
import type { Actor, ExpenseReport } from './mixed/report.js'
import { err } from './result.js'

const report: ExpenseReport = {
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
}
const sato: Actor = { userId: 'sato', role: 'manager' }
const suzuki: Actor = { userId: 'suzuki', role: 'manager' }

describe('混ざった関数', () => {
  // 保存先に申請を入れ、通知の出力を止める準備が要る
  beforeEach(() => {
    reports.set('1', report)
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    reports.clear()
    vi.restoreAllMocks()
  })

  it('理由がないと差し戻せない', () => {
    expect(rejectMixed('1', suzuki, '')).toEqual(err('no_reason'))
  })
})

describe('判定だけの関数', () => {
  it('理由がないと差し戻せない', () => {
    expect(checkReject(report, suzuki, '')).toEqual(err('no_reason'))
  })

  it('本人は差し戻せない', () => {
    expect(checkReject(report, sato, '理由')).toEqual(err('own_report'))
  })
})
