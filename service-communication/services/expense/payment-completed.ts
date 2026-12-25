// 支払いから届く出来事の形を、受け取る側で定義して確かめる
export function parsePaymentCompleted(
  body: unknown,
): { eventId: string; reportId: string } | undefined {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('type' in body) ||
    !('version' in body) ||
    !('eventId' in body) ||
    !('reportId' in body) ||
    body.type !== 'payment.completed' ||
    body.version !== 1 ||
    typeof body.eventId !== 'string' ||
    typeof body.reportId !== 'string'
  ) {
    return undefined
  }
  const { eventId, reportId } = body
  return { eventId, reportId }
}
