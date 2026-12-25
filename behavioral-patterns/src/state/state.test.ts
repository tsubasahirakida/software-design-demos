// 同じテストを、3通りの書き方に通す
import { describe, expect, it } from 'vitest'
import type { Result } from '../result.js'
import * as strings from './a-strings.js'
import * as classes from './b-classes.js'
import * as union from './c-union.js'
import type { Action, ActionError, Actor } from './common.js'

type Harness = {
  run(action: Action, by: Actor): ActionError | undefined
  status(): string
}

// 値を返す版（a と c）を、同じ操作の形にそろえる
function functional<R extends { status: string }>(
  initial: R,
  apply: (report: R, action: Action, by: Actor) => Result<R, ActionError>,
): Harness {
  let report = initial
  return {
    run(action, by) {
      const result = apply(report, action, by)
      if (!result.ok) return result.error
      report = result.value
      return undefined
    },
    status: () => report.status,
  }
}

const versions: [string, () => Harness][] = [
  [
    '(a) 文字列と if',
    () =>
      functional<strings.Report>(
        { applicantId: 'sato', total: 1200, status: 'draft' },
        (report, action, by) => {
          if (action.type === 'reject') {
            return strings.reject(report, by, action.reason)
          }
          return strings[action.type](report, by)
        },
      ),
  ],
  [
    '(b) 状態ごとのクラス',
    () => {
      const report = new classes.Report('sato', 1200)
      return {
        run(action, by) {
          const result =
            action.type === 'reject'
              ? report.reject(by, action.reason)
              : report[action.type](by)
          return result.ok ? undefined : result.error
        },
        status: () => report.status,
      }
    },
  ],
  [
    '(c) 共用体型',
    () =>
      functional<union.Report>(
        { applicantId: 'sato', total: 1200, status: 'draft' },
        (report, action, by) => {
          if (action.type === 'reject') {
            return union.reject(report, by, action.reason)
          }
          return union[action.type](report, by)
        },
      ),
  ],
]

const sato: Actor = { userId: 'sato', role: 'applicant' }
const suzuki: Actor = { userId: 'suzuki', role: 'manager' }

describe.each(versions)('State %s', (_name, start) => {
  it('提出して承認する', () => {
    const report = start()
    expect(report.run({ type: 'submit' }, sato)).toBeUndefined()
    expect(report.run({ type: 'approve' }, suzuki)).toBeUndefined()
    expect(report.status()).toBe('approved')
  })

  it('差し戻して、下書きに戻す', () => {
    const report = start()
    report.run({ type: 'submit' }, sato)
    report.run({ type: 'reject', reason: '領収書がない' }, suzuki)
    expect(report.status()).toBe('rejected')
    expect(report.run({ type: 'reopen' }, sato)).toBeUndefined()
    expect(report.status()).toBe('draft')
  })

  it('下書きは承認できない', () => {
    const report = start()
    expect(report.run({ type: 'approve' }, suzuki)).toBe('not_submitted')
  })

  it('本人は承認できない', () => {
    const report = start()
    report.run({ type: 'submit' }, sato)
    const satoAsManager: Actor = { userId: 'sato', role: 'manager' }
    expect(report.run({ type: 'approve' }, satoAsManager)).toBe('own_report')
  })

  it('本人は差し戻せない', () => {
    const report = start()
    report.run({ type: 'submit' }, sato)
    const satoAsManager: Actor = { userId: 'sato', role: 'manager' }
    const reject: Action = { type: 'reject', reason: '取り下げ' }
    expect(report.run(reject, satoAsManager)).toBe('own_report')
  })
})

describe('(c) で作れない値', () => {
  it('理由のない差し戻しは、型エラーになる', () => {
    // @ts-expect-error rejected には reason が必要
    const report: union.Report = {
      applicantId: 'sato',
      total: 1200,
      status: 'rejected',
    }
    expect(report.status).toBe('rejected')
  })
})
