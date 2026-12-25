// テストごとに別の通知先を渡すので、順番に左右されない
import { describe, expect, it } from 'vitest'
import { recordingNotifier } from '../../shared.js'
import { approve } from './approve.js'

const report = { id: '1', applicantId: 'sato', status: 'submitted' } as const

describe('approve（引数で渡す版）', () => {
  it('本人の承認では通知しない', () => {
    const sent: string[] = []
    approve(report, 'sato', recordingNotifier(sent))
    expect(sent).toHaveLength(0)
  })

  it('承認すると通知する', () => {
    const sent: string[] = []
    approve(report, 'suzuki', recordingNotifier(sent))
    expect(sent).toHaveLength(1)
  })
})
