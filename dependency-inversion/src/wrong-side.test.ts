import { describe, expect, it } from 'vitest'
import { approve } from './interface-on-wrong-side/approve.js'
import type { ReportStorage } from './interface-on-wrong-side/storage/report-storage.js'

describe('承認（インターフェースが保存の側にある版）', () => {
  it('偽物は、SQL が返す行の形をまねる', () => {
    const executed: string[][] = []
    const storage: ReportStorage = {
      runQuery: () => [{ applicant_id: 'sato', status: 'submitted' }],
      execute: (sql, ...params) => {
        executed.push([sql, ...params])
      },
    }

    approve(storage, '1', { userId: 'suzuki', role: 'manager' })

    // 保存されたかを確かめるにも、SQL の文字列を見る
    expect(executed).toEqual([
      ['UPDATE reports SET status = ? WHERE id = ?', 'approved', '1'],
    ])
  })
})
