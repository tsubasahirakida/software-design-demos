import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { ExpenseReport } from '../src/modules/expense/domain/model/expense-report.js'
import { employeeId } from '../src/modules/expense/domain/model/ids.js'
import type { ReportRepository } from '../src/modules/expense/domain/services/ports.js'
import { createMemoryReports } from '../src/modules/expense/infrastructure/memory-reports.js'
import { createSqliteReports } from '../src/modules/expense/infrastructure/sqlite-reports.js'
import { at, draft, sato, suzuki } from './support.js'

let db: DatabaseSync | undefined

const route = { supervisorId: suzuki.userId, needsAccounting: true }

function createSqlite(): ReportRepository {
  db = new DatabaseSync(':memory:')
  return createSqliteReports(db)
}

afterEach(() => {
  db?.close()
  db = undefined
})

// 同じ約束を、2つの実装に確かめる
describe.each([
  ['メモリ', createMemoryReports],
  ['SQLite', createSqlite],
])('%s の ReportRepository', (_name, create) => {
  it('保存していない ID は undefined', async () => {
    const reports = create()
    expect(await reports.findById(await reports.nextId())).toBeUndefined()
  })

  it('明細と承認の記録まで、同じ内容で戻る', async () => {
    const reports = create()
    const report = draft(await reports.nextId(), [120_000, 800])
    report.submit(sato, at)
    report.approve(suzuki, route, at)
    await reports.save(report)
    const found = await reports.findById(report.id)
    expect(found?.snapshot()).toEqual({ ...report.snapshot(), version: 1 })
  })

  it('差し戻しの理由も戻る', async () => {
    const reports = create()
    const report = draft(await reports.nextId())
    report.submit(sato, at)
    report.reject(suzuki, '領収書がありません', route, at)
    await reports.save(report)
    const found = await reports.findById(report.id)
    expect(found?.snapshot().state).toEqual({
      status: 'rejected',
      reason: '領収書がありません',
    })
  })

  it('取り出した集約を変えても、save するまで変わらない', async () => {
    const reports = create()
    const id = await reports.nextId()
    await reports.save(draft(id))
    const loaded = await reports.findById(id)
    loaded?.submit(sato, at)
    expect((await reports.findById(id))?.status).toBe('draft')
  })

  it('読んだあとに別の保存があれば conflict', async () => {
    const reports = create()
    const id = await reports.nextId()
    await reports.save(draft(id))
    const first = (await reports.findById(id))!
    const second = (await reports.findById(id))!
    first.submit(sato, at)
    second.submit(sato, at)
    expect(await reports.save(first)).toEqual({ ok: true, value: undefined })
    expect(await reports.save(second)).toEqual({ ok: false, error: 'conflict' })
  })

  it('同じ ID の新しい申請を2回保存すると conflict', async () => {
    const reports = create()
    const id = await reports.nextId()
    await reports.save(draft(id))
    expect(await reports.save(draft(id))).toEqual({
      ok: false,
      error: 'conflict',
    })
  })

  it('findByApplicant は、その申請者の申請だけを返す', async () => {
    const reports = create()
    const id = await reports.nextId()
    await reports.save(draft(id))
    await reports.save(
      ExpenseReport.create(await reports.nextId(), employeeId('yamada')),
    )
    const found = await reports.findByApplicant(sato.userId)
    expect(found.map((r) => r.id)).toEqual([id])
  })

  it('findAll は保存した順に返す', async () => {
    const reports = create()
    const ids = [await reports.nextId(), await reports.nextId()]
    for (const id of ids) await reports.save(draft(id))
    expect((await reports.findAll()).map((r) => r.id)).toEqual(ids)
  })
})
