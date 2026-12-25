// 組織のデータのうち、経費申請が使う項目だけの写し
import type { DatabaseSync } from 'node:sqlite'
import type { ApplicantNames } from '../application/report-queries.js'
import { employeeId } from '../domain/model/ids.js'
import type { SupervisorDirectory } from '../domain/services/ports.js'
import type { EmployeeChanged } from '../employee-changed.js'

export function createEmployeeCopies(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS expense_employee_copies (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, supervisor_id TEXT,
      revision INTEGER NOT NULL
    )
  `)
  // 届く順番は保証されない。持っている版より新しいときだけ書き換える
  const upsert = db.prepare(`
    INSERT INTO expense_employee_copies VALUES (?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET
      name = excluded.name, supervisor_id = excluded.supervisor_id,
      revision = excluded.revision
    WHERE excluded.revision > expense_employee_copies.revision
  `)
  const select = db.prepare(
    'SELECT name, supervisor_id FROM expense_employee_copies WHERE id = ?',
  )

  const supervisors: SupervisorDirectory = {
    supervisorOf(applicantId) {
      const supervisor = select.get(applicantId)?.supervisor_id
      // 写しにいない申請者は、上長なし。誰も承認できない側に倒れる
      return Promise.resolve(
        typeof supervisor === 'string' ? employeeId(supervisor) : undefined,
      )
    },
  }

  const names: ApplicantNames = (ids) => {
    // 人数分の ? を並べて、1本の SQL でまとめて引く
    const marks = ids.map(() => '?').join(', ')
    const rows = db
      .prepare(
        `SELECT id, name FROM expense_employee_copies WHERE id IN (${marks})`,
      )
      .all(...ids)
    return Promise.resolve(
      new Map(rows.map((row) => [String(row.id), String(row.name)])),
    )
  }

  return {
    apply({ employeeId, name, supervisorId, revision }: EmployeeChanged) {
      upsert.run(employeeId, name, supervisorId, revision)
    },
    supervisors,
    names,
  }
}
