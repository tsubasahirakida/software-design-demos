// クラスの版と関数の版で、同じ結果になる
import { describe, expect, it } from 'vitest'
import { LoggingNotifier, RetryNotifier } from './class-version.js'
import { flakySend } from './flaky.js'
import { withLogging, withRetry, type Send } from './function-version.js'

type Log = (line: string) => void

const versions: {
  name: string
  retryOutside: (log: Log) => Send
  logOutside: (log: Log) => Send
}[] = [
  {
    name: 'クラスの版',
    retryOutside: (log) => {
      const inner = { send: flakySend(log) }
      const notifier = new RetryNotifier(new LoggingNotifier(inner, log), 3)
      return (to, message) => notifier.send(to, message)
    },
    logOutside: (log) => {
      const inner = { send: flakySend(log) }
      const notifier = new LoggingNotifier(new RetryNotifier(inner, 3), log)
      return (to, message) => notifier.send(to, message)
    },
  },
  {
    name: '関数の版',
    retryOutside: (log) => withRetry(withLogging(flakySend(log), log), 3),
    logOutside: (log) => withLogging(withRetry(flakySend(log), 3), log),
  },
]

describe.each(versions)('Decorator（$name）', (version) => {
  const starts = (lines: string[]) =>
    lines.filter((line) => line.startsWith('送信を開始')).length

  it('リトライが外なら、試行のたびにログが出る', () => {
    const lines: string[] = []
    version.retryOutside((line) => lines.push(line))('sato', '承認')
    expect(starts(lines)).toBe(2)
  })

  it('ログが外なら、ログは1回', () => {
    const lines: string[] = []
    version.logOutside((line) => lines.push(line))('sato', '承認')
    expect(starts(lines)).toBe(1)
  })
})
