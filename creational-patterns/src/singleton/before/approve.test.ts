// 2つのテストは、それぞれ単独なら通る。並び順で結果が変わる
import { describe, expect, it } from 'vitest'
import { approve } from './approve.js'
import { NotificationClient } from './notification-client.js'

const report = { id: '1', applicantId: 'sato', status: 'submitted' } as const

describe('approve（Singleton の版）', () => {
  it('本人の承認では通知しない', () => {
    approve(report, 'sato')
    expect(NotificationClient.getInstance().sent).toHaveLength(0)
  })

  it('承認すると通知する', () => {
    approve(report, 'suzuki')
    expect(NotificationClient.getInstance().sent).toHaveLength(1)
  })
})
