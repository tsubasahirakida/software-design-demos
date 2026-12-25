// 支払いから届く出来事を、受け取る側で確かめて、経費申請の言葉に直す
type PaymentEvent = {
  eventId: string
  reportId: string
}

function parse(body: unknown, type: string): PaymentEvent | undefined {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('type' in body) ||
    !('version' in body) ||
    !('eventId' in body) ||
    !('reportId' in body) ||
    body.type !== type ||
    body.version !== 1 ||
    typeof body.eventId !== 'string' ||
    typeof body.reportId !== 'string'
  ) {
    return undefined
  }
  const { eventId, reportId } = body
  return { eventId, reportId }
}

export const parsePaymentCompleted = (body: unknown) =>
  parse(body, 'payment.completed')

export function parsePaymentFailed(body: unknown) {
  const event = parse(body, 'payment.failed')
  if (!event) return undefined
  // 相手の理由の符号は、こちらの差し戻し理由に直す。知らない符号でも取り消す
  const code = (body as { reason?: unknown }).reason
  const reason =
    code === 'transfer_rejected' ? '振込できませんでした' : '支払えませんでした'
  return { ...event, reason }
}
