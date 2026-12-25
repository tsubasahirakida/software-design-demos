// 公開ホストサービス：どのコンテキストからも、同じ形で頼める
export type Notice = { recipientId: string; message: string }

export type NotificationService = {
  notify(notice: Notice): void
}

export function createNotificationService(
  send: (line: string) => void,
): NotificationService {
  return {
    notify: ({ recipientId, message }) =>
      send(`[通知] ${recipientId} さんへ: ${message}`),
  }
}
