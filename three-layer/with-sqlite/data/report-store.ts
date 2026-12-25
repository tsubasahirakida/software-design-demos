// Node.js 26.11.0 で DatabaseSync は Database に改名された。
// 型定義（@types/node）に新しい名前がないので、旧名を使う
import { DatabaseSync } from 'node:sqlite'

export type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'
export type Category = 'transport' | 'lodging' | 'meeting' | 'other'

export type ExpenseItem = {
  date: string
  category: Category
  amount: number
  memo: string
}

export type ExpenseReport = {
  id: string
  applicantId: string
  status: Status
  items: ExpenseItem[]
}

type ReportRow = { id: string; applicant_id: string; status: Status }

const SCHEMA = `
  CREATE TABLE reports (
    id TEXT PRIMARY KEY,
    applicant_id TEXT NOT NULL,
    status TEXT NOT NULL
  );
  CREATE TABLE items (
    report_id TEXT NOT NULL REFERENCES reports (id),
    seq INTEGER NOT NULL,
    date TEXT NOT NULL,
    category TEXT NOT NULL,
    amount INTEGER NOT NULL,
    memo TEXT NOT NULL,
    PRIMARY KEY (report_id, seq)
  );
`

// 公開する関数の形は、Map の版と同じ
export function createReportStore() {
  const db = new DatabaseSync(':memory:')
  db.exec(SCHEMA)

  const itemsOf = (id: string): ExpenseItem[] =>
    db
      .prepare(
        'SELECT date, category, amount, memo FROM items WHERE report_id = ? ORDER BY seq',
      )
      .all(id)
      .map((row) => ({ ...row }) as ExpenseItem)

  const toReport = (row: ReportRow): ExpenseReport => ({
    id: row.id,
    applicantId: row.applicant_id,
    status: row.status,
    items: itemsOf(row.id),
  })

  return {
    nextId: (): string => {
      const row = db.prepare('SELECT COUNT(*) AS count FROM reports').get()
      return String(Number(row?.count) + 1)
    },
    findById: (id: string): ExpenseReport | undefined => {
      const row = db.prepare('SELECT * FROM reports WHERE id = ?').get(id)
      return row && toReport(row as ReportRow)
    },
    findAll: (): ExpenseReport[] =>
      db
        .prepare('SELECT * FROM reports ORDER BY rowid')
        .all()
        .map((row) => toReport(row as ReportRow)),
    save: (report: ExpenseReport): void => {
      db.exec('BEGIN')
      try {
        db.prepare(
          `INSERT INTO reports (id, applicant_id, status) VALUES (?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET status = excluded.status`,
        ).run(report.id, report.applicantId, report.status)
        db.prepare('DELETE FROM items WHERE report_id = ?').run(report.id)
        const insert = db.prepare('INSERT INTO items VALUES (?, ?, ?, ?, ?, ?)')
        report.items.forEach((item, seq) => {
          insert.run(
            report.id,
            seq,
            item.date,
            item.category,
            item.amount,
            item.memo,
          )
        })
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
  }
}

export type ReportStore = ReturnType<typeof createReportStore>
