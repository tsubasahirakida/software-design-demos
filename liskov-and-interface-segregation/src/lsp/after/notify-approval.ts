import type { Notifier } from '../notifier-contract.js'

// どの実装が来ても同じ。分岐がなくなる
export function notifyApproval(
  notifier: Notifier,
  to: string,
  message: string,
): boolean {
  return notifier.send(to, message).ok
}
