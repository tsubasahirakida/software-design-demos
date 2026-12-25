import { describe, expect, it } from 'vitest'
import { approve as approveAfter } from './isp/after/approve.js'
import { createFakeStore as fakeAfter } from './isp/after/fake-store.js'
import { ReportStore } from './isp/after/report-store.js'
import { approve as approveBefore } from './isp/before/approve.js'
import { createFakeStore as fakeBefore } from './isp/before/fake-store.js'
import type { Report } from './isp/before/report-store.js'

const report: Report = {
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  total: 1200,
  month: '2026-12',
}

describe('承認', () => {
  it('before：4つのメソッドを持つ偽物を渡す', () => {
    expect(approveBefore(fakeBefore(report), '1', 'suzuki').ok).toBe(true)
  })

  it('after：2つのメソッドを持つ偽物を渡す', () => {
    expect(approveAfter(fakeAfter(report), '1', 'suzuki').ok).toBe(true)
  })

  it('after：実装のクラスは、そのまま渡せる', () => {
    const store = new ReportStore()
    store.save(report)
    expect(approveAfter(store, '1', 'suzuki').ok).toBe(true)
  })
})
