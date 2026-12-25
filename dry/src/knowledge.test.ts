import { describe, expect, it } from 'vitest'
import { afterManagerApproval as decideForgot } from './knowledge/before-forgot/decide.js'
import { routeLabel as labelForgot } from './knowledge/before-forgot/label.js'
import { submittedMessage as messageForgot } from './knowledge/before-forgot/message.js'
import { afterManagerApproval as decideChanged } from './knowledge/before-changed/decide.js'
import { routeLabel as labelChanged } from './knowledge/before-changed/label.js'
import { submittedMessage as messageChanged } from './knowledge/before-changed/message.js'
import { afterManagerApproval as decideAfter } from './knowledge/after-changed/decide.js'
import { routeLabel as labelAfter } from './knowledge/after-changed/label.js'
import { submittedMessage as messageAfter } from './knowledge/after-changed/message.js'

// 基準を15万円に変えたあとのテスト。label.ts を直し忘れた版も通ってしまう
describe.each([
  ['直した版', decideChanged, labelChanged, messageChanged],
  ['label.ts を直し忘れた版', decideForgot, labelForgot, messageForgot],
  ['基準を1か所にした版', decideAfter, labelAfter, messageAfter],
])('%s', (_name, decide, label, message) => {
  it('15万円から経理の承認が要る', () => {
    expect(decide(149_999)).toBe('approved')
    expect(decide(150_000)).toBe('awaiting_accounting')
  })

  it('経路の表示', () => {
    expect(label(5_000)).toBe('上長の承認')
    expect(label(200_000)).toBe('上長と経理の承認')
  })

  it('提出の文面', () => {
    expect(message('1', 5_000)).toBe('申請 1 が提出されました')
    expect(message('1', 200_000)).toContain('15万円以上')
  })
})
