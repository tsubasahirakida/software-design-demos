import { createPaymentModule } from '@demo/payment'
import { DatabaseSync } from 'node:sqlite'

// 支払いのパッケージだけを組み立てる、もう1つのアプリ
export function buildPaymentService(
  db = new DatabaseSync(':memory:'),
  write: (line: string) => void = console.log,
) {
  return createPaymentModule({
    db,
    onCompleted: (event) => {
      write(`支払い完了の知らせ: 申請 ${event.reportId}`)
      return Promise.resolve()
    },
  })
}
