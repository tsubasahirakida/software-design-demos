import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSqliteQueries } from '../src/modules/expense/infrastructure/sqlite-queries.js'
import { createSqliteReports } from '../src/modules/expense/infrastructure/sqlite-reports.js'
import { createOrganization } from '../src/modules/organization/index.js'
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
  const organization = createOrganization(db)
  // 名前を何回、何人分聞いたかを記録する
  const asked: (readonly string[])[] = []
  const queries = createSqliteQueries(db, (ids) => {
    asked.push(ids)
    return organization.namesOf(ids)
  })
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
  return { queries, sent, waiting, asked }
}

describe('読む側', () => {
  it('承認待ちは、組織の名前と合成して返す', async () => {
    const { queries, sent, waiting, asked } = await seed()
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
    // 2件でも、問い合わせは1回で、同じ人は1度だけ聞く
    expect(asked).toEqual([['sato']])
  })

  it('月ごとの集計は、承認済みと支払い済みだけを数える', async () => {
    const { queries } = await seed()
    expect(await queries.monthlyTotals()).toEqual([
      {
        month: '2026-12',
        applicantId: 'sato',
        category: 'transport',
        total: 500,
      },
    ])
  })
})
