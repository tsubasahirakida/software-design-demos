// 「経理の承認が要るのは、いくらからか」を知っているのは、このファイルだけ
export const ACCOUNTING_THRESHOLD = 150_000

export function needsAccounting(total: number): boolean {
  return total >= ACCOUNTING_THRESHOLD
}

// 文面に出す表記も、同じ数から作る
export const thresholdText = `${ACCOUNTING_THRESHOLD / 10_000}万円`
