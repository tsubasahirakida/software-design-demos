import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ReportRepository } from '../src/modules/expense/domain/services/ports.js'
import { createSqliteReports } from '../src/modules/expense/infrastructure/sqlite-reports.js'
import { draft } from './support.js'

let db: DatabaseSync
let reports: ReportRepository

beforeEach(() => {
  db = new DatabaseSync(':memory:')
  reports = createSqliteReports(db)
})
afterEach(() => db.close())

const count = (table: string) =>
  db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.n

describe('SQLite 版', () => {
  it('明細の途中で失敗したら、申請の行も残らない', async () => {
    // 2件目の明細の書き込みだけを、DB に失敗させる
    db.exec(`
      CREATE TRIGGER fail_second_item BEFORE INSERT ON expense_report_items
      WHEN NEW.seq = 1 BEGIN SELECT RAISE(ABORT, 'disk full'); END
    `)
    const report = draft(await reports.nextId())
    await expect(reports.save(report)).rejects.toThrow('disk full')
    expect([count('expense_reports'), count('expense_report_items')]).toEqual([
      0, 0,
    ])
  })

  it('手で壊した金額は、復元のときに例外になる', async () => {
    const report = draft(await reports.nextId())
    await reports.save(report)
    db.exec('UPDATE expense_report_items SET amount = -5')
    await expect(reports.findById(report.id)).rejects.toThrow(
      '保存データの明細が不正です',
    )
  })

  it('手で状態だけ書き換えた行は、復元できてしまう', async () => {
    const report = draft(await reports.nextId())
    await reports.save(report)
    db.exec("UPDATE expense_reports SET status = 'approved'")
    const found = await reports.findById(report.id)
    expect([found?.status, found?.approvals]).toEqual(['approved', []])
  })
})
