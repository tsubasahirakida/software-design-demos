// SDK を乗り換えるときに書くのは、このアダプタだけ
import type { Notifier } from '../notifier.js'
import type { createPostal } from './vendor/postal.js'

export function postalNotifier(
  postal: ReturnType<typeof createPostal>,
): Notifier {
  return {
    send(to, message) {
      try {
        postal.post({ to: `${to}@example.com`, text: message })
      } catch (error) {
        // SDK の例外を、そのまま業務の側へ出さない
        throw new Error('メールを送れませんでした', { cause: error })
      }
    },
  }
}
