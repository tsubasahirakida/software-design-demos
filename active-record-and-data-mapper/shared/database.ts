import { DatabaseSync, type SQLOutputValue } from 'node:sqlite'
import type { Category, ExpenseItem } from '../data-mapper/expense-report.js'

export function openDatabase(): DatabaseSync {
  const db = new DatabaseSync(':memory:')
  db.exec(`
    CREATE TABLE reports (
      id TEXT PRIMARY KEY,
      applicant_id TEXT NOT NULL,
      status TEXT NOT NULL,
      rejection_reason TEXT
    ) STRICT;
    CREATE TABLE items (
      report_id TEXT NOT NULL REFERENCES reports (id),
      seq INTEGER NOT NULL,
      date TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('transport', 'lodging', 'meeting', 'other')),
      amount INTEGER NOT NULL CHECK (amount > 0),
      memo TEXT NOT NULL,
      PRIMARY KEY (report_id, seq)
    ) STRICT;
  `)
  return db
}

export function inTransaction(db: DatabaseSync, write: () => void): void {
  db.exec('BEGIN')
  try {
    write()
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function replaceItems(
  db: DatabaseSync,
  id: string,
  items: ExpenseItem[],
): void {
  db.prepare('DELETE FROM items WHERE report_id = ?').run(id)
  const insert = db.prepare(
    'INSERT INTO items (report_id, seq, date, category, amount, memo) VALUES (?, ?, ?, ?, ?, ?)',
  )
  items.forEach(({ date, category, amount, memo }, seq) =>
    insert.run(id, seq, date, category, amount, memo),
  )
}

function isCategory(value: SQLOutputValue | undefined): value is Category {
  return (
    value === 'transport' ||
    value === 'lodging' ||
    value === 'meeting' ||
    value === 'other'
  )
}

export function readItems(db: DatabaseSync, id: string): ExpenseItem[] {
  return db
    .prepare(
      'SELECT date, category, amount, memo FROM items WHERE report_id = ? ORDER BY seq',
    )
    .all(id)
    .map(({ date, category, amount, memo }) => {
      if (
        typeof date !== 'string' ||
        !isCategory(category) ||
        typeof amount !== 'number' ||
        typeof memo !== 'string'
      ) {
        throw new Error(`申請 ${id} の明細を復元できません`)
      }
      return { date, category, amount, memo }
    })
}
