import { describe, expect, it } from 'vitest'
import { ExpenseReport } from '../src/domain/model/expense-report.js'

const sato = { userId: 'sato', role: 'applicant' } as const
const suzuki = { userId: 'suzuki', role: 'manager' } as const
const item = {
  date: '2026-12-01',
  category: 'transport',
  amount: 1200,
  memo: '往復',
} as const

describe('ドメインモデル', () => {
  it('明細なしでは提出できない', () => {
    const report = ExpenseReport.create('1', sato.userId)
    expect(report.submit(sato)).toEqual({ ok: false, error: 'no_items' })
  })

  it('金額には1円以上の整数が必要', () => {
    const report = ExpenseReport.create('1', sato.userId)
    for (const amount of [0, -1, 1.5]) {
      expect(report.addItem(sato, { ...item, amount })).toEqual({
        ok: false,
        error: 'invalid_item',
      })
    }
  })

  it('自分の提出済み申請は承認できない', () => {
    const report = ExpenseReport.create('1', sato.userId)
    report.addItem(sato, item)
    report.submit(sato)
    expect(report.approve({ ...sato, role: 'manager' })).toEqual({
      ok: false,
      error: 'approve_own_report',
    })
    expect(report.status).toBe('submitted')
  })

  it('差し戻しの理由は明細とともに保存用の値へ出せる', () => {
    const report = ExpenseReport.create('1', sato.userId)
    report.addItem(sato, item)
    report.submit(sato)
    report.reject(suzuki, '要確認')
    expect(report.snapshot()).toMatchObject({
      state: { status: 'rejected', reason: '要確認' },
      items: [item],
    })
  })
})
