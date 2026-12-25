export interface Notifier {
  notify(to: string, message: string): void
}

export class MailNotifier implements Notifier {
  notify(to: string, message: string): void {
    console.log(`[メール] ${to} さんへ: ${message}`)
  }
}

export class ChatNotifier implements Notifier {
  notify(to: string, message: string): void {
    console.log(`[チャット] @${to} ${message}`)
  }
}
