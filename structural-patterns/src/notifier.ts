// 自分の側の窓口。業務のコードが知るのは、これだけ
export interface Notifier {
  send(to: string, message: string): void
}
