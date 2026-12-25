import { beforeEach, describe, expect, it } from 'vitest'
import { approve } from './after/approval/approve.js'
import { MemoryReportRepository } from './after/infrastructure/memory-report-repository.js'

// 準備:ここから
let reports: MemoryReportRepository
const notifier = { send: () => {} }

beforeEach(() => {
  reports = new MemoryReportRepository()
  reports.save({ id: '1', applicantId: 'sato', status: 'submitted' })
})
// 準備:ここまで

describe('承認（after）', () => {
  it('上長が承認すると、承認済みになる', () => {
    approve({ reports, notifier }, '1', { userId: 'suzuki', role: 'manager' })
    expect(reports.findById('1')?.status).toBe('approved')
  })

  it('本人は承認できない', () => {
    const by = { userId: 'sato', role: 'manager' } as const
    const result = approve({ reports, notifier }, '1', by)
    expect(result).toEqual({ ok: false, error: 'own_report' })
  })
})
