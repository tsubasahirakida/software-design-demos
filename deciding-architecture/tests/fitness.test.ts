// fitness function：承認の1操作で読む回数に上限を置く（ADR 0002）
import { describe, expect, it } from 'vitest'
import { measure } from '../checks/scenario.js'

// 集約の読み込み3回（申請、明細、承認の記録）と、上長の問い合わせ1回
const APPROVE_SELECT_BUDGET = 4

describe('性能の fitness function', () => {
  it.each([0, 20])(
    '過去の申請が%i件でも、承認の SELECT は上限以内',
    async (past) => {
      // 上長の承認で終わる金額と、経理の承認まで要る金額
      for (const amount of [100, 100_000]) {
        const { approve, accounting } = await measure(past, amount)
        const approvals = amount < 100_000 ? [approve] : [approve, accounting]
        for (const selects of approvals) {
          // 0回なら、数え方が壊れている
          expect(selects.length).toBeGreaterThan(0)
          expect(selects.length).toBeLessThanOrEqual(APPROVE_SELECT_BUDGET)
        }
      }
    },
  )
})
