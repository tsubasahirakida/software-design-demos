import { afterEach, describe, expect, it, vi } from 'vitest'
import * as after from './after/notify.js'
import * as afterWithChat from './after-with-chat/notify.js'
import * as before from './before/notify.js'
import * as beforeWithChat from './before-with-chat/notify.js'

function sentBy(notify: (applicantId: string, reportId: string) => void) {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})
  notify('sato', '1')
  return log.mock.calls.map((args) => String(args[0]))
}

afterEach(() => {
  vi.restoreAllMocks()
})

// 同じテストを、作り込んだ版と素直な版の両方に当てる
describe.each([
  ['before', before],
  ['after', after],
])('%s', (_name, { notifyApproved }) => {
  it('申請者にメールを1通送る', () => {
    expect(sentBy(notifyApproved)).toEqual([
      '[メール] sato さんへ: 申請 1 が承認されました',
    ])
  })
})

describe.each([
  ['before-with-chat', beforeWithChat],
  ['after-with-chat', afterWithChat],
])('%s', (_name, { notifyApproved }) => {
  it('メールとチャットの両方に送る', () => {
    expect(sentBy(notifyApproved)).toEqual([
      '[メール] sato さんへ: 申請 1 が承認されました',
      '[チャット] @sato 申請 1 が承認されました',
    ])
  })
})
