// Adapter：Acme の SDK を、自分の側の Notifier に合わせる
import type { Notifier } from '../notifier.js'
import type { AcmeMailClient } from './vendor/acme-mail.js'

export function acmeNotifier(client: AcmeMailClient): Notifier {
  return {
    send(to, message) {
      const response = client.deliver({
        recipients: [`${to}@example.com`],
        subject: '経費申請のお知らせ',
        body: message,
      })
      // 戻り値の失敗を、自分の側の知らせ方（例外）に変える
      if (response.status === 'refused') {
        throw new Error(`メールを送れませんでした（code ${response.code}）`)
      }
    },
  }
}
