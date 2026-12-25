import { describe, expect, it } from 'vitest'
import { reportId } from '../src/domain/model/ids.js'
import { at, draft, sato, suzuki } from './support.js'

describe('ドメインイベント', () => {
  it('差し戻しの出来事は、あとから変えられない', () => {
    const report = draft(reportId('1'))
    const route = { supervisorId: suzuki.userId, needsAccounting: false }
    report.submit(sato, at)
    report.pullEvents()
    report.reject(suzuki, '領収書がない', route, at)
    const [event] = report.pullEvents()
    expect(event?.type).toBe('ReportRejected')
    expect(Object.isFrozen(event)).toBe(true)
  })
})
