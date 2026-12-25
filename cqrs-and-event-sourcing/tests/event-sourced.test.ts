import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { daysToApprove } from '../event-sourced/days-to-approve.js'
import type { ReportEvent } from '../event-sourced/events.js'
import { approve, netTotal, restore, submit } from '../event-sourced/report.js'
import { createEventStore } from '../event-sourced/store.js'

let db: DatabaseSync

beforeEach(() => {
  db = new DatabaseSync(':memory:')
})
afterEach(() => db.close())

const history: ReportEvent[] = [
  { type: 'ReportCreated', at: '2026-12-01T00:00:00Z', applicantId: 'sato' },
  {
    type: 'ItemAdded',
    at: '2026-12-01T00:00:00Z',
    category: 'lodging',
    amount: 11_000,
    taxRate: 10,
  },
  { type: 'ReportSubmitted', at: '2026-12-02T00:00:00Z' },
  {
    type: 'ReportApproved',
    at: '2026-12-05T00:00:00Z',
    approverId: 'suzuki',
  },
]

describe('出来事から作る状態', () => {
  it('順に適用すると、今の状態になる', () => {
    expect(restore(history)).toMatchObject({
      status: 'approved',
      applicantId: 'sato',
    })
  })

  it('途中まで適用すると、過去の状態になる', () => {
    expect(restore(history.slice(0, 2)).status).toBe('draft')
  })

  it('操作は、状態を変えずに出来事を返す', () => {
    const state = restore(history.slice(0, 2))
    expect(submit(state, 'now')).toEqual([
      { type: 'ReportSubmitted', at: 'now' },
    ])
    expect(state.status).toBe('draft')
    expect(approve(state, 'suzuki', 'now')).toBe('approve_not_pending')
  })

  it('同じ版に足す2つ目は conflict', () => {
    const store = createEventStore(db)
    store.append('1', 0, history.slice(0, 2))
    const added = history.slice(2, 3)
    expect(store.append('1', 2, added)).toBe('ok')
    expect(store.append('1', 2, added)).toBe('conflict')
  })

  it('あとから、承認までの日数を作れる', () => {
    const store = createEventStore(db)
    store.append('1', 0, history)
    expect(daysToApprove(store.loadAll())).toEqual({ '1': 3 })
  })
})

// taxRate がなかったころに書かれた行
const OLD_ROW = `
  INSERT INTO events VALUES ('old', 1, 'ItemAdded',
    '{"type":"ItemAdded","at":"2026-01-01T00:00:00Z",' ||
    '"category":"other","amount":1100}')
`

describe('古い出来事', () => {
  it('そのまま適用すると、税抜きの合計が NaN になる', () => {
    createEventStore(db)
    db.exec(OLD_ROW)
    const row = db.prepare('SELECT data FROM events').get()!
    const raw = JSON.parse(String(row.data)) as ReportEvent
    expect(netTotal(restore([raw]))).toBeNaN()
  })

  it('読むときに補うと、計算できる', () => {
    const store = createEventStore(db)
    db.exec(OLD_ROW)
    expect(netTotal(restore(store.load('old')))).toBe(1000)
  })
})
