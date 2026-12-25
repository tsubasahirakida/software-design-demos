import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { monthlyTotals } from '../single-model/monthly-totals.js'
import { createSqliteQueries } from '../src/infrastructure/sqlite-queries.js'
import { createSqliteReports } from '../src/infrastructure/sqlite-reports.js'
import { at, draft, sato, suzuki } from './support.js'

let db: DatabaseSync

beforeEach(() => {
  db = new DatabaseSync(':memory:')
})
afterEach(() => db.close())

const route = { supervisorId: suzuki.userId, needsAccounting: true }

// 下書き、提出済み、経理の承認待ち、承認済みを1件ずつ保存する
async function seed() {
  const reports = createSqliteReports(db)
  const queries = createSqliteQueries(db)
  const make = async (amounts: number[]) =>
    draft(await reports.nextId(), amounts)

  const unsent = await make([100])
  const sent = await make([1000, 2000])
  sent.submit(sato, at)
  const waiting = await make([100_000])
  waiting.submit(sato, at)
  waiting.approve(suzuki, route, at)
  const done = await make([500])
  done.submit(sato, at)
  done.approve(suzuki, { ...route, needsAccounting: false }, at)

  for (const report of [unsent, sent, waiting, done]) {
    await reports.save(report)
  }
  return { reports, queries, sent, waiting }
}

describe('読む側', () => {
  it('承認待ちは、提出済みと経理の承認待ちを返す', async () => {
    const { queries, sent, waiting } = await seed()
    db.exec("INSERT INTO applicants VALUES ('sato', '佐藤')")
    expect(await queries.pendingApprovals()).toEqual([
      {
        id: sent.id,
        applicantName: '佐藤',
        status: 'submitted',
        total: 3000,
      },
      {
        id: waiting.id,
        applicantName: '佐藤',
        status: 'awaiting_accounting',
        total: 100_000,
      },
    ])
  })

  it('集約で集計した結果と、SQL の結果が一致する', async () => {
    const { reports, queries } = await seed()
    expect(await queries.monthlyTotals()).toEqual(await monthlyTotals(reports))
  })
})
