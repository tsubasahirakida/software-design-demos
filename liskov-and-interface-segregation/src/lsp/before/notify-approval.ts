import {
  ChatNotifier,
  SMS_LIMIT,
  SmsNotifier,
  type Notifier,
} from './notifier.js'

// 使う側が、実装ごとの事情を知っている
export function notifyApproval(
  notifier: Notifier,
  to: string,
  message: string,
): boolean {
  if (notifier instanceof ChatNotifier && !notifier.hasAccount(to)) {
    return false
  }
  if (notifier instanceof SmsNotifier) {
    message = message.slice(0, SMS_LIMIT)
  }
  notifier.send(to, message)
  return true
}
