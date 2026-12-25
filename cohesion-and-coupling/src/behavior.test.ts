import { describe, expect, it } from 'vitest'
import { approve as approveAfterTax } from './after-with-tax/approval.js'
import { listRows as listAfterTax } from './after-with-tax/list.js'
import { paymentAmount as payAfterTax } from './after-with-tax/payment.js'
import type { ExpenseReport as TaxReport } from './after-with-tax/report.js'
import { approve as approveAfter } from './after/approval.js'
import { listRows as listAfter } from './after/list.js'
import { paymentAmount as payAfter } from './after/payment.js'
import { approve as approveBeforeTax } from './before-with-tax/approval.js'
import { listRows as listBeforeTax } from './before-with-tax/list.js'
import { paymentAmount as payBeforeTax } from './before-with-tax/payment.js'
import { approve as approveBefore } from './before/approval.js'
import { listRows as listBefore } from './before/list.js'
import { paymentAmount as payBefore } from './before/payment.js'
import type { ExpenseReport } from './before/report.js'

const report = (): ExpenseReport => ({
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  items: [
    { date: '2026-12-01', category: 'lodging', amount: 12000, memo: '' },
    { date: '2026-12-02', category: 'meeting', amount: 1500, memo: '' },
  ],
})

// 同じテストを、整理する前と後の両方に当てる
describe.each([
  ['before', approveBefore, listBefore, payBefore],
  ['after', approveAfter, listAfter, payAfter],
])('%s', (_name, approve, listRows, paymentAmount) => {
  it('承認すると、通知の文面に合計が入る', () => {
    expect(approve(report(), 'suzuki')).toBe(
      'sato さんへ: 申請 1（13,500円）が承認されました',
    )
  })

  it('一覧と支払額が同じ合計になる', () => {
    const target = report()
    approve(target, 'suzuki')
    expect(listRows([target])).toEqual(['1 sato 13,500円'])
    expect(paymentAmount(target)).toBe(13500)
  })

  it('本人は承認できない', () => {
    expect(() => approve(report(), 'sato')).toThrow('承認できません')
  })
})

const taxReport = (): TaxReport => ({
  ...report(),
  items: [
    {
      date: '2026-12-01',
      category: 'lodging',
      amount: 12000,
      taxRate: 10,
      memo: '',
    },
    {
      date: '2026-12-02',
      category: 'meeting',
      amount: 1500,
      taxRate: 8,
      memo: '',
    },
  ],
})

describe.each([
  ['before-with-tax', approveBeforeTax, listBeforeTax, payBeforeTax],
  ['after-with-tax', approveAfterTax, listAfterTax, payAfterTax],
])('%s', (_name, approve, listRows, paymentAmount) => {
  it('通知、一覧、支払額がすべて税込みになる', () => {
    const target = taxReport()
    expect(approve(target, 'suzuki')).toBe(
      'sato さんへ: 申請 1（14,820円）が承認されました',
    )
    expect(listRows([target])).toEqual(['1 sato 14,820円'])
    expect(paymentAmount(target)).toBe(14820)
  })
})
