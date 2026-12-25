// 通知モジュール。誰に何を知らせるかは知らない。頼まれたとおりに届けるだけ
export type NotificationApi = {
  send(to: string, message: string): void
}

export function createNotification(
  write: (line: string) => void = console.log,
): NotificationApi {
  return {
    send: (to, message) => write(`[通知] ${to}へ: ${message}`),
  }
}
