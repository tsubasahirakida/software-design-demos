import { describe, expect, it } from 'vitest'
import { createTransfer } from './transfer.js'

describe('支払い', () => {
  it('振込先は支払先の口座、費用の計上先は支払先の部署になる', () => {
    const payee = {
      employeeId: 'sato',
      bankAccount: 'sato-account',
      costCenter: 'sales',
    }
    expect(createTransfer(1200, payee)).toEqual({
      account: 'sato-account',
      amount: 1200,
      costCenter: 'sales',
    })
  })
})
