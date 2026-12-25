// 通知も「外の仕組みへの出力」なので、データソース層に置く
export type Notifier = {
  send: (to: string, message: string) => void
}

export const consoleNotifier: Notifier = {
  send: (to, message) => console.log(`[通知] ${to}へ: ${message}`),
}
