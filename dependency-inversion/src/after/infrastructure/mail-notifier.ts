import type { Notifier } from '../approval/ports.js'

// 本物のメール送信の代わりに、画面に出す
export class MailNotifier implements Notifier {
  send(to: string, message: string): void {
    console.log(`[メール] ${to} さんへ: ${message}`)
  }
}
