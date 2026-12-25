// 腐敗防止層：銀行 API の形と言葉を、支払いの言葉に翻訳する
import { err, ok } from '../../../shared/result.js'
import type { BankApi } from '../../external/bank-api.js'
import type { Bank } from '../bank.js'

export function createBankAcl(api: BankApi): Bank {
  return {
    transfer({ paymentId, account, amountYen }) {
      const response = api.send({
        brcd: account.branch,
        acct_no: account.number,
        amt_sen: String(amountYen * 100),
        req_id: paymentId,
      })
      if (response.rc === '00' && response.tx !== undefined) {
        return ok({ receiptNo: response.tx })
      }
      // 知らないコードは、相手の都合の失敗として扱う
      return err(
        response.rc === 'E014' ? 'unknown_account' : 'bank_unavailable',
      )
    },
  }
}
