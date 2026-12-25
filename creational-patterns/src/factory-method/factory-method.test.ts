// 同じテストを、クラスの版と関数の版の両方に通す
import { describe, expect, it } from 'vitest'
import type { Result } from '../result.js'
import {
  recordingNotifier,
  type ApprovalError,
  type Report,
} from '../shared.js'
import { TestApprovalService } from './class-version.js'
import { approve } from './function-version.js'

type Setup = () => {
  approve: (report: Report, by: string) => Result<Report, ApprovalError>
  sent: string[]
}

const versions: [string, Setup][] = [
  [
    'クラスの版',
    () => {
      const service = new TestApprovalService()
      return {
        approve: (report, by) => service.approve(report, by),
        sent: service.sent,
      }
    },
  ],
  [
    '関数の版',
    () => {
      const sent: string[] = []
      return {
        approve: (report, by) =>
          approve(() => recordingNotifier(sent), report, by),
        sent,
      }
    },
  ],
]

const report: Report = { id: '1', applicantId: 'sato', status: 'submitted' }

describe.each(versions)('Factory Method（%s）', (_name, setup) => {
  it('承認すると申請者に知らせる', () => {
    const service = setup()
    expect(service.approve(report, 'suzuki').ok).toBe(true)
    expect(service.sent).toEqual(['sato: 申請 1 が承認されました'])
  })

  it('本人の承認では知らせない', () => {
    const service = setup()
    expect(service.approve(report, 'sato').ok).toBe(false)
    expect(service.sent).toEqual([])
  })
})
