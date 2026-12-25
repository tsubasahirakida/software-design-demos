// 新しい実行時の名前は Database。使用する @types/node は旧名を宣言する。
import type { DatabaseSync } from 'node:sqlite'
import {
  ExpenseReport,
  type ReportSnapshot,
} from '../domain/model/expense-report.js'
import type { ReportRepository } from '../domain/services/ports.js'

export function createSqliteReports(db: DatabaseSync): ReportRepository {
  db.exec(`
    CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, snapshot TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS report_sequence (id INTEGER PRIMARY KEY, value INTEGER NOT NULL);
    INSERT OR IGNORE INTO report_sequence (id, value)
    SELECT 1, COALESCE(MAX(CAST(id AS INTEGER)), 0) FROM reports;
  `)
  const nextId = db.prepare(
    'UPDATE report_sequence SET value = value + 1 WHERE id = 1 RETURNING value',
  )
  const findById = db.prepare('SELECT snapshot FROM reports WHERE id = ?')
  const findAll = db.prepare('SELECT snapshot FROM reports ORDER BY rowid')
  const save = db.prepare(`
    INSERT INTO reports (id, snapshot) VALUES (?, ?)
    ON CONFLICT(id) DO UPDATE SET snapshot = excluded.snapshot
  `)

  // このテーブルに書き込むのは同じ版の save だけ。外から取り込む場合は検証が要る。
  const restore = ({ snapshot }: { snapshot?: unknown }) =>
    ExpenseReport.reconstruct(JSON.parse(String(snapshot)) as ReportSnapshot)

  return {
    nextId: () => Promise.resolve(String(nextId.get()?.value)),
    findById(id) {
      const row = findById.get(id)
      return Promise.resolve(row && restore(row))
    },
    findAll: () => Promise.resolve(findAll.all().map(restore)),
    save(report) {
      save.run(report.id, JSON.stringify(report.snapshot()))
      return Promise.resolve()
    },
  }
}
