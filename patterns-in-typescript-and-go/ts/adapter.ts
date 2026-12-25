// Adapter：外の SDK を、自分の側の Notifier に合わせる
export interface Notifier {
  send(to: string, message: string): void
}

// 外の SDK のつもりの偽物。第15章の SDK を簡単にした形
export class AcmeMailClient {
  readonly delivered: string[] = []

  deliver(address: string, body: string): { ok: boolean } {
    this.delivered.push(`${address}: ${body}`)
    return { ok: address.includes('@') }
  }
}

export const acmeNotifier = (client: AcmeMailClient): Notifier => ({
  send(to, message) {
    if (!client.deliver(`${to}@example.com`, message).ok) {
      throw new Error('メールを送れませんでした')
    }
  },
})
