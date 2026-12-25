import { expect, it } from 'vitest'
import {
  ExpenseReport,
  type Actor,
} from '../domain-model/domain/expense-report.js'
import { ExpenseReport as ChangedReport } from '../domain-model-with-change/domain/expense-report.js'

const sato: Actor = { userId: 'sato', role: 'applicant' }
const suzuki: Actor = { userId: 'suzuki', role: 'manager' }
const takahashi: Actor = { userId: 'takahashi', role: 'accounting' }
const item = {
  date: '2026-12-01',
  category: 'transport',
  amount: 100_000,
  memo: '',
} as const

it('保存なしで、明細がない申請を提出できないことを確かめる', () => {
  const report = ExpenseReport.create('1', sato.userId)
  expect(report.submit(sato)).toEqual({ ok: false, error: 'no_items' })
})

it('自分の申請は上長でも承認できない', () => {
  const report = ExpenseReport.create('1', sato.userId)
  report.addItem(sato, item)
  report.submit(sato)
  expect(report.approve({ ...sato, role: 'manager' })).toEqual({
    ok: false,
    error: 'approve_own_report',
  })
})

it('保存用の写しを書き換えても、申請の状態は変わらない', () => {
  const report = ExpenseReport.create('1', sato.userId)
  const snapshot = report.snapshot()
  snapshot.state = { status: 'approved' }
  expect(report.status).toBe('draft')
})

it('10万円は経理が差し戻せる', () => {
  const report = ChangedReport.create('1', sato.userId)
  report.addItem(sato, item)
  report.submit(sato)
  expect(report.approve(suzuki)).toMatchObject({
    ok: true,
    value: { status: 'awaiting_accounting' },
  })
  expect(report.reject(takahashi, '領収書なし').ok).toBe(true)
  expect(report.snapshot().state).toEqual({
    status: 'rejected',
    reason: '領収書なし',
  })
})
