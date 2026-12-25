import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createReportList } from '../projection/report-list.js'
import { wireDelayed } from '../projection/wire.js'
import { compose } from '../src/compose.js'
import { employeeId } from '../src/domain/model/ids.js'

let db: DatabaseSync

beforeEach(() => {
  db = new DatabaseSync(':memory:')
  vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  db.close()
  vi.restoreAllMocks()
})

const sato = { userId: employeeId('sato'), role: 'applicant' } as const
const suzuki = { userId: employeeId('suzuki'), role: 'manager' } as const

async function submitted() {
  const { service, events } = compose(db)
  const list = createReportList(db)
  const flush = wireDelayed(events, list)
  const { id } = await service.createDraft(sato)
  await service.addItem(id, sato, {
    date: '2026-12-01',
    category: 'other',
    amount: 1200,
    memo: '',
  })
  await service.submit(id, sato)
  return { id, service, list, flush }
}

const statusOf = (list: ReturnType<typeof createReportList>) =>
  list.rows()[0]?.status

describe('出来事で作る一覧', () => {
  it('配るまでは、古い状態が読める', async () => {
    const { id, service, list, flush } = await submitted()
    flush()
    await service.approve(id, suzuki)
    expect(statusOf(list)).toBe('submitted')
    flush()
    expect(statusOf(list)).toBe('approved')
  })

  it('下書きに戻す操作には出来事がなく、差し戻しのまま残る', async () => {
    const { id, service, list, flush } = await submitted()
    await service.reject(id, suzuki, '領収書がありません')
    await service.reopen(id, sato)
    flush()
    expect(statusOf(list)).toBe('rejected')
  })

  it('消すと、今の状態からは日時が戻らない', async () => {
    const { list, flush } = await submitted()
    flush()
    expect(list.rows()[0]?.submitted_at).not.toBeNull()
    list.clear()
    list.rebuildFromState()
    expect(list.rows()[0]).toMatchObject({
      status: 'submitted',
      total: 1200,
      submitted_at: null,
    })
  })
})
