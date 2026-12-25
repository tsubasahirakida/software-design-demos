import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { approve } from './before/approve.js'
import { sendNotification } from './before/notify.js'
import type { Actor, ExpenseReport } from './before/report.js'
import { reports } from './before/store.js'

vi.mock('./before/notify.js', () => ({ sendNotification: vi.fn() }))

const suzuki: Actor = { userId: 'suzuki', role: 'manager' }
const sato: Actor = { userId: 'sato', role: 'manager' }
const tanaka: Actor = { userId: 'tanaka', role: 'employee' }

const submitted = (): ExpenseReport => ({
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  total: 1200,
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-01T00:00:00Z'))
  reports.clear()
  reports.set('1', submitted())
})

afterEach(() => {
  vi.useRealTimers()
  vi.mocked(sendNotification).mockClear()
})

describe('before', () => {
  it('承認すると、時刻が入り、申請者に通知する', () => {
    approve('1', suzuki)
    expect(reports.get('1')).toMatchObject({
      status: 'approved',
      approvedAt: '2026-12-01T00:00:00.000Z',
    })
    expect(sendNotification).toHaveBeenCalledWith(
      'sato',
      '申請 1 が承認されました',
    )
  })

  it('上長でなければ承認できない', () => {
    expect(() => approve('1', tanaka)).toThrow('上長だけ')
  })

  it('本人は承認できない', () => {
    expect(() => approve('1', sato)).toThrow('自分の申請')
  })

  it('承認済みは、もう承認できない', () => {
    approve('1', suzuki)
    expect(() => approve('1', suzuki)).toThrow('提出済みだけ')
  })
})
