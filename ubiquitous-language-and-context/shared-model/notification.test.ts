import { describe, expect, it } from 'vitest'
import { approvalMail } from './notification.js'
import { hire } from './organization.js'

describe('通知', () => {
  it('承認されたことを申請者のメールアドレスに知らせる', () => {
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
    expect(approvalMail(report, sato)).toEqual({
      to: 'sato@example.com',
      body: '申請 1 が承認されました',
    })
  })
})
