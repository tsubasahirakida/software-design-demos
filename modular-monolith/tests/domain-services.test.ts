import { describe, expect, it } from 'vitest'
import {
  employeeId,
  reportId,
} from '../src/modules/expense/domain/model/ids.js'
import {
  approvalRoute,
  type AccountingPolicy,
} from '../src/modules/expense/domain/services/approval-route.js'
import { checkMonthlyLimit } from '../src/modules/expense/domain/services/monthly-limit.js'
import { at, draft, sato } from './support.js'

const suzuki = employeeId('suzuki')

describe('承認の経路', () => {
  it('10万円以上は経理の承認も要る', () => {
    const route = approvalRoute(draft(reportId('1'), [100_000]), suzuki)
    expect(route).toEqual({ supervisorId: suzuki, needsAccounting: true })
  })

  it('決め方を差し替えられる', () => {
    // 仮のルール：明細が3件以上なら経理も見る
    const manyItems: AccountingPolicy = (report) => report.items.length >= 3
    const report = draft(reportId('1'), [1000, 1000, 1000])
    const route = approvalRoute(report, suzuki, manyItems)
    expect(route.needsAccounting).toBe(true)
  })
})

describe('月の上限', () => {
  const submitted = (id: string, yen: number) => {
    const report = draft(reportId(id), [yen])
    report.submit(sato, at)
    return report
  }

  it('提出された申請と合わせて50万円までは通る', () => {
    const others = [submitted('1', 400_000)]
    const candidate = draft(reportId('2'), [100_000])
    expect(checkMonthlyLimit(candidate, others).ok).toBe(true)
  })

  it('超えると monthly_limit', () => {
    const others = [submitted('1', 400_000)]
    const candidate = draft(reportId('2'), [100_001])
    expect(checkMonthlyLimit(candidate, others)).toEqual({
      ok: false,
      error: 'monthly_limit',
    })
  })

  it('下書きは数えない', () => {
    const others = [draft(reportId('1'), [400_000])]
    const candidate = draft(reportId('2'), [200_000])
    expect(checkMonthlyLimit(candidate, others).ok).toBe(true)
  })
})
