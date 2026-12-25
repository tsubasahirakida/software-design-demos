import { describe, expect, it } from 'vitest'
import { hire } from './organization.js'
import { createTransfer } from './payment.js'

describe('支払い', () => {
  it('振込先は申請者の口座、費用の計上先は申請者の部署になる', () => {
    const sato = hire({
      id: 'sato',
      name: '佐藤',
      departmentId: 'sales',
      rank: 1,
    })
    const report = {
      id: '1',
      applicantId: 'sato',
      status: 'approved' as const,
      total: 1200,
    }
    expect(createTransfer(report, sato)).toEqual({
      account: 'sato-account',
      amount: 1200,
      costCenter: 'sales',
    })
  })
})
