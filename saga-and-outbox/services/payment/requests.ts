// 支払いが受け取る形を、自分の側で確かめる（腐敗防止層）
// どちらの形も、支払いを1件作る依頼に直す
export type PaymentRequest = {
  // 同じ依頼が2回届いたと分かる ID
  id: string
  reportId: string
  payeeId: string
  amountYen: number
}

function fields(body: unknown, type: string, idKey: string, payeeKey: string) {
  if (typeof body !== 'object' || body === null) return undefined
  const record = body as Record<string, unknown>
  const id = record[idKey]
  const payeeId = record[payeeKey]
  const { reportId, amountYen } = record
  if (
    record.type !== type ||
    record.version !== 1 ||
    typeof id !== 'string' ||
    typeof payeeId !== 'string' ||
    typeof reportId !== 'string' ||
    typeof amountYen !== 'number'
  ) {
    return undefined
  }
  return { id, reportId, payeeId, amountYen }
}

// コレオグラフィ：経費申請が公表した出来事
export const fromReportApproved = (body: unknown): PaymentRequest | undefined =>
  fields(body, 'expense.report_approved', 'eventId', 'applicantId')

// オーケストレーション：支払いが受け付けるコマンド
export const fromCreatePayment = (body: unknown): PaymentRequest | undefined =>
  fields(body, 'payment.create', 'commandId', 'payeeId')
