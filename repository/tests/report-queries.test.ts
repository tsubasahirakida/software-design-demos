import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createSqliteReports } from '../src/infrastructure/sqlite-reports.js'
import { createBloatedFake } from '../too-many-queries/bloated-fake.js'
import { createSqliteReportQueries } from '../too-many-queries/report-queries.js'
import { draft } from './support.js'

describe('費目ごとの合計', () => {
  it('全部を足した偽物と、読み取りの窓口の SQL が同じ値になる', async () => {
    using db = new DatabaseSync(':memory:')
    const reports = createSqliteReports(db)
    const fake = createBloatedFake()
    const report = draft(await reports.nextId(), [1200, 800])
    await reports.save(report)
    await fake.save(report)

    const rows = await createSqliteReportQueries(db).totalByCategory()

    expect(rows).toEqual([{ category: 'transport', total: 2000 }])
    expect(await fake.totalByCategory()).toEqual({ transport: 2000 })
  })
})
