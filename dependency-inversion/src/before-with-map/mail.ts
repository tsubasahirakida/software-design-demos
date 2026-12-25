// 本物のメール送信の代わりに、画面に出す
export function sendMail(to: string, message: string): void {
  console.log(`[メール] ${to} さんへ: ${message}`)
}
