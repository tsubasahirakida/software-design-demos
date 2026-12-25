// Decorator：送信の関数を包んで、ログを足す
export type Send = (to: string, message: string) => void

export const withLogging =
  (send: Send, log: (line: string) => void): Send =>
  (to, message) => {
    log(`送信: ${to}`)
    send(to, message)
  }
