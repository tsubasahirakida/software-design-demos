import { describe, expect, it } from 'vitest'
import { createBankApi, type BankApi } from '../external/bank-api.js'
import { createBankAcl } from './acl/bank-acl.js'

const account = { branch: '001', number: '1234567' }
const request = { paymentId: 'pay-1', account, amountYen: 1200 }

describe('銀行 API の腐敗防止層', () => {
  it('円の金額を、銭の文字列にして渡す', () => {
    const sent: string[] = []
    const api: BankApi = {
      send: (r) => {
        sent.push(r.amt_sen)
        return { rc: '00', tx: 'TX-1' }
      },
    }
    createBankAcl(api).transfer(request)
    expect(sent).toEqual(['120000'])
  })

  it('口座がないという応答を、支払いの言葉の失敗にする', () => {
    const bank = createBankAcl(createBankApi([]))
    expect(bank.transfer(request)).toEqual({
      ok: false,
      error: 'unknown_account',
    })
  })

  it('知らないコードは、銀行が使えない失敗にする', () => {
    const bank = createBankAcl({ send: () => ({ rc: 'E999' }) })
    expect(bank.transfer(request)).toEqual({
      ok: false,
      error: 'bank_unavailable',
    })
  })
})
