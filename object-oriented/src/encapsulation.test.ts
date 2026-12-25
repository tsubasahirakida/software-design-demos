import { describe, expect, it } from 'vitest'
import { bulkApprove as bulkApproveAfter } from './after/bulk-approve.js'
import { ExpenseReport, type Actor } from './after/report.js'
import { approve } from './before/approval.js'
import { bulkApprove as bulkApproveBefore } from './before/bulk-approve.js'
import type { ExpenseReport as OpenReport } from './before/report.js'

const sato: Actor = { userId: 'sato', role: 'employee' }
const satoAsManager: Actor = { userId: 'sato', role: 'manager' }
const suzuki: Actor = { userId: 'suzuki', role: 'manager' }

const item = {
  date: '2026-12-01',
  category: 'other' as const,
  amount: 1200,
  memo: '',
}

describe('before：公開されたデータ', () => {
  const submitted = (): OpenReport => ({
    id: '1',
    applicantId: 'sato',
    status: 'submitted',
    items: [item],
  })

  it('approve は本人の承認を断る', () => {
    expect(() => approve(submitted(), satoAsManager)).toThrow(
      '自分の申請は承認できません',
    )
  })

  it('一括承認は、本人の申請も承認できてしまう', () => {
    const report = submitted()
    bulkApproveBefore([report], satoAsManager)
    expect(report.status).toBe('approved')
  })
})

describe('after：カプセル化した申請', () => {
  const submitted = (): ExpenseReport => {
    const report = ExpenseReport.create('1', 'sato')
    report.addItem(sato, item)
    report.submit(sato)
    return report
  }

  it('一括承認でも、本人の申請は承認されない', () => {
    const report = submitted()
    expect(bulkApproveAfter([report], satoAsManager)).toEqual(['1'])
    expect(report.status).toBe('submitted')
  })

  it('返した明細を書き換えても、中は変わらない', () => {
    const report = submitted()
    for (const copy of report.items) copy.amount = 1_000_000
    expect(report.total).toBe(1200)
  })

  it('提出したあとは明細を足せない', () => {
    expect(() => submitted().addItem(sato, item)).toThrow(
      '明細を変えられるのは下書きだけです',
    )
  })

  it('差し戻した申請は、下書きに戻して出し直せる', () => {
    const report = submitted()
    report.reject(suzuki, '領収書がありません')
    report.reopen(sato)
    report.submit(sato)
    expect(report.status).toBe('submitted')
  })
})

describe('TypeScript の private', () => {
  class Soft {
    private status = 'submitted'
    read(): string {
      return this.status
    }
  }

  it('角かっこで書くと、型検査を通って書き換えられる', () => {
    const soft = new Soft()
    soft['status'] = 'approved'
    expect(soft.read()).toBe('approved')
  })
})
