import { describe, expect, it } from 'vitest'
import { approve, reject } from './approval-service.js'
import type { Actor, Report } from './report.js'

const suzuki: Actor = { userId: 'suzuki', role: 'manager' }
const takahashi: Actor = { userId: 'takahashi', role: 'accounting' }

const submitted = (): Report => ({
  applicantId: 'sato',
  status: 'submitted',
  amounts: [100_000],
  approvals: [],
})

describe('悪い例：データだけの申請', () => {
  it('経理の承認待ちを経て承認済みになる', () => {
    const report = submitted()
    approve(report, suzuki, 'suzuki')
    approve(report, takahashi, 'suzuki')
    expect(report.status).toBe('approved')
  })

  it('経理が差し戻せる', () => {
    const report = submitted()
    approve(report, suzuki, 'suzuki')
    expect(reject(report, takahashi, 'suzuki')).toBe('ok')
  })

  it('ルールを通さずに状態を書き換えられる', () => {
    const report = submitted()
    report.status = 'approved'
    expect(report.approvals).toEqual([])
  })
})
