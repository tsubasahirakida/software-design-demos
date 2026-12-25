import { describe, expect, it } from 'vitest'
import { ExpenseReport, type Approver } from './after.js'
import { updateStatus, type ExpRec } from './before.js'

const manager: Approver = { employeeId: 'suzuki', supervisesApplicant: true }

describe('列名が出るコード', () => {
  it('存在しない番号の状態も、そのまま書き込める', () => {
    const rec: ExpRec = {
      exp_id: '1',
      appl_emp_cd: 'sato',
      appl_sts: 0,
      flag1: false,
      rmks: '',
    }
    updateStatus(rec, 9)
    expect(rec.appl_sts).toBe(9)
  })
})

describe('業務の言葉のコード', () => {
  it('上長が理由を付けて差し戻すと、差し戻したという出来事が返る', () => {
    const report = new ExpenseReport('1', 'sato')
    expect(report.reject(manager, '領収書がありません')).toEqual({
      ok: true,
      value: {
        type: 'ReportRejected',
        reportId: '1',
        rejectedBy: 'suzuki',
        reason: '領収書がありません',
      },
    })
  })

  it('理由がなければ差し戻せない', () => {
    const report = new ExpenseReport('1', 'sato')
    expect(report.reject(manager, '')).toEqual({
      ok: false,
      error: 'reason_required',
    })
  })
})
