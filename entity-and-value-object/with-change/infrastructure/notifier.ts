import type { Notifier } from '../domain/services/ports.js'

export const consoleNotifier: Notifier = {
  send: (to, message) => console.log(`[通知] ${to}へ: ${message}`),
}
