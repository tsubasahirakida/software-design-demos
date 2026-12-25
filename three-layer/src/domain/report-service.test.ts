import { beforeEach, describe, expect, it } from 'vitest'
// ドメイン層のテストでも、保存の層を用意して渡す必要がある
import { createReportStore } from '../data/report-store.js'
import {
  createReportService,
  type Actor,
  type ExpenseItem,
  type ReportService,
} from './report-service.js'

// 準備:ここから
const sato: Actor = { userId: 'sato', role: 'applicant' }
const suzuki: Actor = { userId: 'suzuki', role: 'manager' }
const takahashi: Actor = { userId: 'takahashi', role: 'accounting' }
const item = (amount: number): ExpenseItem => ({
  date: '2026-12-01',
  category: 'other',
  amount,
  memo: '',
})

let service: ReportService

beforeEach(() => {
  service = createReportService(createReportStore(), { send: () => {} })
})

function submitted(amount: number): void {
  service.createDraft(sato)
  service.addItem('1', sato, item(amount))
  service.submit('1', sato)
}
// 準備:ここまで

describe('ドメイン層（HTTP なし）', () => {
  it('明細がない申請は提出できない', () => {
    service.createDraft(sato)
    expect(service.submit('1', sato)).toEqual({ ok: false, error: 'no_items' })
  })

  it('金額は1円以上の整数', () => {
    service.createDraft(sato)
    for (const amount of [0, -1, 1.5]) {
      expect(service.addItem('1', sato, item(amount))).toEqual({
        ok: false,
        error: 'invalid_item',
      })
    }
  })

  it('自分の申請は承認できない', () => {
    submitted(1000)
    expect(service.approve('1', { userId: 'sato', role: 'manager' })).toEqual({
      ok: false,
      error: 'approve_own_report',
    })
  })

  it('提出したあとは明細を変えられない', () => {
    submitted(1000)
    expect(service.addItem('1', sato, item(1))).toEqual({
      ok: false,
      error: 'items_only_draft',
    })
  })

  it('承認の前には支払えない', () => {
    submitted(1000)
    expect(service.pay('1', takahashi)).toEqual({
      ok: false,
      error: 'pay_only_approved',
    })
  })

  it('差し戻した申請は下書きに戻して出し直せる', () => {
    submitted(1000)
    service.reject('1', suzuki, '領収書がありません')
    service.reopen('1', sato)
    expect(service.submit('1', sato)).toEqual({
      ok: true,
      value: { status: 'submitted' },
    })
  })

  it('10万円未満は上長の承認で承認済みになる', () => {
    submitted(99_999)
    expect(service.approve('1', suzuki)).toEqual({
      ok: true,
      value: { status: 'approved' },
    })
  })
})
