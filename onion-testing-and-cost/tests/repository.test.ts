import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { ExpenseReport } from '../src/domain/model/expense-report.js'
import { createMemoryReports } from '../src/infrastructure/memory-reports.js'
import { createSqliteReports } from '../src/infrastructure/sqlite-reports.js'

const implementations = [
  ['Map', () => ({ reports: createMemoryReports(), close: () => {} })],
  [
    'SQLite',
    () => {
      const db = new DatabaseSync(':memory:')
      return { reports: createSqliteReports(db), close: () => db.close() }
    },
  ],
] as const

describe.each(implementations)('%s の保存契約', (_label, open) => {
  it('見つからないIDで undefined を返し、IDを重複発行しない', async () => {
    const { reports, close } = open()
    try {
      expect(await reports.findById('missing')).toBeUndefined()
      const ids = await Promise.all([reports.nextId(), reports.nextId()])
      expect(new Set(ids).size).toBe(2)
    } finally {
      close()
    }
  })

  it('save まで変更を公開せず、状態と理由と明細を復元する', async () => {
    const { reports, close } = open()
    try {
      const sato = { userId: 'sato', role: 'applicant' } as const
      const report = ExpenseReport.create(await reports.nextId(), sato.userId)
      await reports.save(report)
      report.addItem(sato, {
        date: '2026-12-01',
        category: 'transport',
        amount: 1200,
        memo: '往復',
      })
      report.submit(sato)
      report.reject({ userId: 'suzuki', role: 'manager' }, '要確認')
      expect((await reports.findById(report.id))?.status).toBe('draft')
      await reports.save(report)
      expect((await reports.findById(report.id))?.snapshot()).toEqual(
        report.snapshot(),
      )
      expect((await reports.findAll()).map((saved) => saved.id)).toEqual([
        report.id,
      ])
    } finally {
      close()
    }
  })
})
