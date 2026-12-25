import { describe, expect, it } from 'vitest'
import { approve, type Report } from './approve.js'
import { createApprovedEvents } from './events.js'

const report: Report = {
  id: '1',
  applicantId: 'sato',
  total: 1200,
  status: 'submitted',
}

describe('Observer', () => {
  it('登録した全部に知らせる', () => {
    const events = createApprovedEvents()
    const received: string[] = []
    events.subscribe((event) => received.push(`A ${event.reportId}`))
    events.subscribe((event) => received.push(`B ${event.reportId}`))

    approve(report, 'suzuki', events.publish)

    expect(received).toEqual(['A 1', 'B 1'])
  })

  it('先の受ける側が例外を投げると、後ろは呼ばれない', () => {
    const events = createApprovedEvents()
    const received: string[] = []
    events.subscribe(() => {
      throw new Error('通知に失敗')
    })
    events.subscribe((event) => received.push(event.reportId))

    expect(() => approve(report, 'suzuki', events.publish)).toThrow()
    expect(received).toEqual([])
  })
})
