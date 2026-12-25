import { describe, expect, it } from 'vitest'
import { approve } from './after/approve.js'
import { decideApproval, type Notification } from './after/decide-approval.js'
import type { Actor, ExpenseReport } from './after/report.js'
import { err } from './result.js'

const suzuki: Actor = { userId: 'suzuki', role: 'manager' }
const sato: Actor = { userId: 'sato', role: 'manager' }
const tanaka: Actor = { userId: 'tanaka', role: 'employee' }
const now = new Date('2026-12-01T00:00:00Z')

const submitted: ExpenseReport = {
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  total: 1200,
}

describe('after', () => {
  it('承認すると、時刻が入り、申請者への通知が返る', () => {
    expect(decideApproval(submitted, suzuki, now)).toEqual({
      ok: true,
      value: {
        report: {
          ...submitted,
          status: 'approved',
          approvedAt: '2026-12-01T00:00:00.000Z',
        },
        notifications: [{ to: 'sato', message: '申請 1 が承認されました' }],
      },
    })
  })

  it('上長でなければ承認できない', () => {
    expect(decideApproval(submitted, tanaka, now)).toEqual(err('not_manager'))
  })

  it('本人は承認できない', () => {
    expect(decideApproval(submitted, sato, now)).toEqual(err('own_report'))
  })

  it('承認済みは、もう承認できない', () => {
    const approved: ExpenseReport = { ...submitted, status: 'approved' }
    expect(decideApproval(approved, suzuki, now)).toEqual(err('not_submitted'))
  })
})

describe('after の approve', () => {
  it('承認した値を保存し、通知を呼ぶ', () => {
    const reports = new Map([['1', submitted]])
    const sent: Notification[] = []
    const notify = (notification: Notification) => sent.push(notification)

    approve({ reports, notify, now: () => now }, '1', suzuki)

    expect(reports.get('1')?.status).toBe('approved')
    expect(sent).toEqual([{ to: 'sato', message: '申請 1 が承認されました' }])
  })
})
