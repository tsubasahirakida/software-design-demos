import type { DatabaseSync, SQLOutputValue } from 'node:sqlite'
import { inTransaction, readItems, replaceItems } from '../shared/database.js'
import { ExpenseReport, type ReportState } from './expense-report.js'

export function stateFromRow(
  id: string,
  status: SQLOutputValue | undefined,
  reason: SQLOutputValue | undefined,
): ReportState {
  switch (status) {
    case 'draft':
    case 'submitted':
    case 'approved':
    case 'paid':
      if (reason !== null)
        throw new Error(`申請 ${id} の状態と差し戻し理由が一致しません`)
      return { status }
    case 'rejected':
      if (typeof reason !== 'string' || reason === '')
        throw new Error(`申請 ${id} の差し戻し理由がありません`)
      return { status, reason }
    default:
      throw new Error(`申請 ${id} の状態を復元できません`)
  }
}

export class ReportMapper {
  readonly #db: DatabaseSync

  constructor(db: DatabaseSync) {
    this.#db = db
  }

  findById(id: string): ExpenseReport | undefined {
    const row = this.#db
      .prepare(
        'SELECT applicant_id, status, rejection_reason FROM reports WHERE id = ?',
      )
      .get(id)
    if (!row) return undefined
    if (typeof row.applicant_id !== 'string')
      throw new Error(`申請 ${id} の申請者がありません`)

    return ExpenseReport.reconstruct({
      id,
      applicantId: row.applicant_id,
      state: stateFromRow(id, row.status, row.rejection_reason),
      items: readItems(this.#db, id),
    })
  }

  save(report: ExpenseReport): void {
    const { id, applicantId, state, items } = report.snapshot()
    const reason = state.status === 'rejected' ? state.reason : null
    inTransaction(this.#db, () => {
      this.#db
        .prepare(
          `
        INSERT INTO reports (id, applicant_id, status, rejection_reason) VALUES (?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET
          status = excluded.status, rejection_reason = excluded.rejection_reason
      `,
        )
        .run(id, applicantId, state.status, reason)
      replaceItems(this.#db, id, items)
    })
  }
}
