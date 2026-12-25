import { describe, expect, it } from 'vitest'
import {
  submitInDepartment,
  submitPerReport,
} from '../big-aggregate/concurrent-submit.js'
import { memoChangedById } from '../object-reference/by-id.js'
import { memoChangedByReference } from '../object-reference/by-reference.js'
import { ExpenseItem } from '../src/domain/model/expense-item.js'
import {
  ExpenseReport,
  type Actor,
} from '../src/domain/model/expense-report.js'
import { employeeId, reportId } from '../src/domain/model/ids.js'
import * as oneAggregate from '../too-small/one-aggregate.js'
import * as separateItems from '../too-small/separate-items.js'
import { ExpenseItem as ChangedItem } from '../with-change/domain/model/expense-item.js'
import { ExpenseReport as ChangedReport } from '../with-change/domain/model/expense-report.js'

const sato: Actor = { userId: employeeId('sato'), role: 'applicant' }
const suzuki: Actor = { userId: employeeId('suzuki'), role: 'manager' }

function item(amount = 1200): ExpenseItem {
  const result = ExpenseItem.create({
    date: '2026-12-01',
    category: 'other',
    amount,
    memo: '',
  })
  if (!result.ok) throw new Error(result.error)
  return result.value
}

// 保存も HTTP も使わない。集約だけで不変条件を確かめる
function submitted(amount?: number): ExpenseReport {
  const report = ExpenseReport.create(reportId('1'), sato.userId)
  report.addItem(sato, item(amount))
  report.submit(sato)
  return report
}

describe('不変条件', () => {
  it('明細がない申請は提出できない', () => {
    const report = ExpenseReport.create(reportId('1'), sato.userId)
    expect(report.submit(sato)).toEqual({ ok: false, error: 'no_items' })
  })

  it('提出したあとは明細を変えられない', () => {
    const report = submitted()
    expect(report.addItem(sato, item())).toEqual({
      ok: false,
      error: 'items_only_draft',
    })
  })

  it('申請者は自分の申請を承認できない', () => {
    const result = submitted().approve({ ...sato, role: 'manager' })
    expect(result).toEqual({ ok: false, error: 'approve_own_report' })
  })

  it('承認すると、誰がどの役割で承認したかが残る', () => {
    const report = submitted()
    report.approve(suzuki)
    expect(report.approvals).toEqual([
      { approverId: 'suzuki', role: 'manager' },
    ])
  })

  it('提出前の申請は、役割より先に状態で断る', () => {
    const report = ExpenseReport.create(reportId('1'), sato.userId)
    const takahashi: Actor = {
      userId: employeeId('takahashi'),
      role: 'accounting',
    }
    expect(report.approve(takahashi)).toEqual({
      ok: false,
      error: 'approve_not_submitted',
    })
    expect(report.reject(takahashi, '理由')).toEqual({
      ok: false,
      error: 'reject_not_submitted',
    })
  })
})

describe('中身は外から変えられない', () => {
  it('型を外して足しても、写しが変わるだけ', () => {
    const report = submitted()
    ;(report.items as ExpenseItem[]).push(item())
    expect(report.items).toHaveLength(1)
    expect(report.total.yen).toBe(1200)
  })
})

describe('変更要求を入れた集約', () => {
  it('10万円以上は、承認の記録が2件になる', () => {
    const report = ChangedReport.create(reportId('1'), sato.userId)
    const created = ChangedItem.create({
      date: '2026-12-01',
      category: 'lodging',
      amount: 100_000,
      memo: '',
    })
    if (!created.ok) throw new Error(created.error)
    report.addItem(sato, created.value)
    report.submit(sato)
    report.approve(suzuki)
    report.approve({ userId: employeeId('takahashi'), role: 'accounting' })
    expect(report.status).toBe('approved')
    expect(report.approvals.map((a) => a.role)).toEqual([
      'manager',
      'accounting',
    ])
  })

  it('経理が差し戻すと、上長の承認の記録も空になる', () => {
    const report = ChangedReport.create(reportId('1'), sato.userId)
    const created = ChangedItem.create({
      date: '2026-12-01',
      category: 'lodging',
      amount: 100_000,
      memo: '',
    })
    if (!created.ok) throw new Error(created.error)
    report.addItem(sato, created.value)
    report.submit(sato)
    report.approve(suzuki)
    expect(report.approvals).toHaveLength(1)
    const takahashi: Actor = {
      userId: employeeId('takahashi'),
      role: 'accounting',
    }
    report.reject(takahashi, '領収書がありません')
    expect(report.approvals).toEqual([])
  })
})

describe('集約の大きさ', () => {
  it('部署を集約にすると、10件の提出のうち9件が衝突する', () => {
    expect(submitInDepartment()).toMatchObject({ saved: 1, conflicts: 9 })
  })

  it('申請を集約にすると、衝突しない', async () => {
    expect(await submitPerReport()).toMatchObject({ saved: 10, conflicts: 0 })
  })

  it('明細を別の集約にすると、提出済みの申請に明細が増える', () => {
    expect(separateItems.submitWhileAddingItem()).toEqual({
      status: 'submitted',
      items: [1200, 50_000],
    })
  })

  it('1つの集約なら、後から保存した明細の追加が断られる', async () => {
    expect(await oneAggregate.submitWhileAddingItem()).toEqual({
      added: 'conflict',
      status: 'submitted',
      items: [1200],
    })
  })
})

describe('ほかの集約は ID で参照する', () => {
  it('オブジェクトで参照すると、申請の保存が社員まで書き戻す', () => {
    expect(memoChangedByReference()).toBe('suzuki')
  })

  it('ID で参照すれば、組織の変更は残る', () => {
    expect(memoChangedById()).toBe('tanaka')
  })
})
