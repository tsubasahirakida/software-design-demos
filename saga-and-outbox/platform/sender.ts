// 仲介役に1件送る。指定のトピックの前後でプロセスを落とすスイッチ付き
import { createCaller } from './call.js'
import type { Message } from './outbox.js'

export function createSender(from: string) {
  const call = createCaller(from, 1000)
  return async ({ topic, body }: Message) => {
    if (process.env.CRASH_BEFORE_SEND === topic) process.exit(1)
    await call('broker', 'POST', `/topics/${topic}/messages`, body)
    if (process.env.CRASH_AFTER_SEND === topic) process.exit(1)
  }
}
