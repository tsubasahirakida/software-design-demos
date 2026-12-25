// 同じことを、関数を受け取って関数を返す形で書いた版
export type Send = (to: string, message: string) => void

export const withLogging =
  (send: Send, log: (line: string) => void): Send =>
  (to, message) => {
    log(`送信を開始: ${to}`)
    send(to, message)
    log(`送信に成功: ${to}`)
  }

export const withRetry =
  (send: Send, attempts: number): Send =>
  (to, message) => {
    for (let attempt = 1; ; attempt += 1) {
      try {
        send(to, message)
        return
      } catch (error) {
        if (attempt >= attempts) throw error
      }
    }
  }
