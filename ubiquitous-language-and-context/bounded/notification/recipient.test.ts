import { describe, expect, it } from 'vitest'
import { approvalMail } from './recipient.js'

describe('通知', () => {
  it('承認されたことを申請者のメールアドレスに知らせる', () => {
    const recipient = { employeeId: 'sato', email: 'sato@example.com' }
    expect(approvalMail('1', recipient)).toEqual({
      to: 'sato@example.com',
      body: '申請 1 が承認されました',
    })
  })
})
