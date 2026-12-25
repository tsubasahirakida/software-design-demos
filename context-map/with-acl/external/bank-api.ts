// 外部の銀行 API の偽物。引数の形も、エラーの返し方も、こちらでは変えられない
export type BankApiRequest = {
  brcd: string // 支店番号
  acct_no: string // 口座番号
  amt_sen: string // 金額。単位は銭（1円 = 100銭）で、文字列
  req_id: string
}

export type BankApiResponse = { rc: string; tx?: string }

export type BankApi = {
  send(request: BankApiRequest): BankApiResponse
}

export function createBankApi(
  accounts: string[],
  log: (line: string) => void = () => {},
): BankApi {
  return {
    send(request) {
      log(`[銀行 API に届いた要求] ${JSON.stringify(request)}`)
      // 例外を投げず、rc の値で失敗を返す
      if (!accounts.includes(request.acct_no)) return { rc: 'E014' }
      return { rc: '00', tx: `TX-${request.req_id}` }
    },
  }
}
