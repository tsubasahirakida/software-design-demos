// 送り先が2つになったので、ここで初めて窓口を作る
export interface Notifier {
  send(to: string, message: string): void
}

export const mailNotifier: Notifier = {
  send(to, message) {
    console.log(`[メール] ${to} さんへ: ${message}`)
  },
}

export const chatNotifier: Notifier = {
  send(to, message) {
    console.log(`[チャット] @${to} ${message}`)
  },
}
