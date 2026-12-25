// 悪い例：インスタンスが1つで、どこからでも取れる通知クライアント
export class NotificationClient {
  static #instance: NotificationClient | undefined
  readonly sent: string[] = []

  private constructor() {}

  static getInstance(): NotificationClient {
    this.#instance ??= new NotificationClient()
    return this.#instance
  }

  send(to: string, message: string): void {
    this.sent.push(`${to}: ${message}`)
  }
}
