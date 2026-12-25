// 組織モジュール。公開 API は、このファイルが export するものだけ
import type { DatabaseSync } from 'node:sqlite'

export type Employee = {
  id: string
  name: string
  supervisorId: string | null
}

export type OrganizationApi = {
  supervisorOf(employeeId: string): Promise<string | undefined>
  // 一覧で使う。1人ずつ聞かずに、まとめて聞けるようにする
  namesOf(employeeIds: readonly string[]): Promise<Map<string, string>>
}

const EMPLOYEES: Employee[] = [
  { id: 'suzuki', name: '鈴木', supervisorId: null },
  { id: 'sato', name: '佐藤', supervisorId: 'suzuki' },
]

export function createOrganization(
  db: DatabaseSync,
  employees: Employee[] = EMPLOYEES,
): OrganizationApi {
  db.exec(`
    CREATE TABLE IF NOT EXISTS organization_employees (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, supervisor_id TEXT
    )
  `)
  const insert = db.prepare(
    'INSERT OR IGNORE INTO organization_employees VALUES (?, ?, ?)',
  )
  for (const { id, name, supervisorId } of employees) {
    insert.run(id, name, supervisorId)
  }
  const select = db.prepare(
    'SELECT name, supervisor_id FROM organization_employees WHERE id = ?',
  )

  return {
    supervisorOf(employeeId) {
      const supervisor = select.get(employeeId)?.supervisor_id
      return Promise.resolve(
        typeof supervisor === 'string' ? supervisor : undefined,
      )
    },
    namesOf(employeeIds) {
      // 人数分の ? を並べて、1本の SQL でまとめて引く
      const marks = employeeIds.map(() => '?').join(', ')
      const rows = db
        .prepare(
          `SELECT id, name FROM organization_employees WHERE id IN (${marks})`,
        )
        .all(...employeeIds)
      return Promise.resolve(
        new Map(rows.map((row) => [String(row.id), String(row.name)])),
      )
    },
  }
}
