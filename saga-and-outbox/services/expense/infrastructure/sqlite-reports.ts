// Node.js 26.11.0 で DatabaseSync は Database に改名された。型定義が追いつくまで旧名を使う
import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Category } from '../domain/model/expense-item.js'
import {
  ExpenseReport,
  type Approval,
  type ReportSnapshot,
  type ReportState,
  type Status,
} from '../domain/model/expense-report.js'
import { employeeId, reportId, type ReportId } from '../domain/model/ids.js'
import { err, ok, type Result } from '../domain/model/result.js'
import type { ReportRepository } from '../domain/services/ports.js'

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS expense_reports (
    id TEXT PRIMARY KEY, applicant_id TEXT NOT NULL,
    status TEXT NOT NULL, rejection_reason TEXT, version INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS expense_report_items (
    report_id TEXT NOT NULL REFERENCES expense_reports (id), seq INTEGER NOT NULL,
    date TEXT NOT NULL, category TEXT NOT NULL,
    amount INTEGER NOT NULL, memo TEXT NOT NULL,
    PRIMARY KEY (report_id, seq)
  );
  CREATE TABLE IF NOT EXISTS expense_report_approvals (
    report_id TEXT NOT NULL REFERENCES expense_reports (id), seq INTEGER NOT NULL,
    approver_id TEXT NOT NULL, role TEXT NOT NULL,
    PRIMARY KEY (report_id, seq)
  );
`

// 列の文字列を状態に戻す。状態が増えたら、ここで型エラーになる
function stateOf(value: string, reason: unknown): ReportState {
  const status = value as Status
  switch (status) {
    case 'draft':
    case 'submitted':
    case 'awaiting_accounting':
    case 'approved':
    case 'paid':
      return { status }
    case 'rejected':
      if (typeof reason === 'string' && reason !== '') return { status, reason }
      throw new Error('差し戻しの理由がありません')
    default: {
      const unhandled: never = status
      throw new Error(`知らない状態です: ${String(unhandled)}`)
    }
  }
}

function roleOf(role: string): Approval['role'] {
  if (role === 'manager' || role === 'accounting') return role
  throw new Error(`知らない役割です: ${role}`)
}

export function createSqliteReports(db: DatabaseSync): ReportRepository {
  db.exec(SCHEMA)

  const selectReport = db.prepare('SELECT * FROM expense_reports WHERE id = ?')
  const selectIds = db.prepare('SELECT id FROM expense_reports ORDER BY rowid')
  const selectIdsOf = db.prepare(
    'SELECT id FROM expense_reports WHERE applicant_id = ? ORDER BY rowid',
  )
  const selectItems = db.prepare(
    'SELECT * FROM expense_report_items WHERE report_id = ? ORDER BY seq',
  )
  const selectApprovals = db.prepare(
    'SELECT * FROM expense_report_approvals WHERE report_id = ? ORDER BY seq',
  )
  const insertReport = db.prepare(`
    INSERT INTO expense_reports (id, applicant_id, status, rejection_reason, version)
    VALUES (?, ?, ?, ?, 1) ON CONFLICT (id) DO NOTHING
  `)
  const updateReport = db.prepare(`
    UPDATE expense_reports SET status = ?, rejection_reason = ?, version = version + 1
    WHERE id = ? AND version = ?
  `)
  const deleteItems = db.prepare(
    'DELETE FROM expense_report_items WHERE report_id = ?',
  )
  const insertItem = db.prepare(
    'INSERT INTO expense_report_items VALUES (?, ?, ?, ?, ?, ?)',
  )
  const deleteApprovals = db.prepare(
    'DELETE FROM expense_report_approvals WHERE report_id = ?',
  )
  const insertApproval = db.prepare(
    'INSERT INTO expense_report_approvals VALUES (?, ?, ?, ?)',
  )

  // 3つのテーブルの行から、集約を1つ組み立てる
  function load(id: ReportId): ExpenseReport | undefined {
    const row = selectReport.get(id)
    if (!row) return undefined
    return ExpenseReport.reconstruct({
      id,
      applicantId: employeeId(String(row.applicant_id)),
      state: stateOf(String(row.status), row.rejection_reason),
      items: selectItems.all(id).map((item) => ({
        date: String(item.date),
        category: String(item.category) as Category,
        amount: Number(item.amount),
        memo: String(item.memo),
      })),
      approvals: selectApprovals.all(id).map((approval) => ({
        approverId: employeeId(String(approval.approver_id)),
        role: roleOf(String(approval.role)),
      })),
      version: Number(row.version),
    })
  }

  // 版が0なら新規。それ以外は、読んだ版のままの行だけを更新する
  function writeReport(snapshot: ReportSnapshot): boolean {
    const { id, applicantId, state, version } = snapshot
    const reason = state.status === 'rejected' ? state.reason : null
    const written =
      version === 0
        ? insertReport.run(id, applicantId, state.status, reason)
        : updateReport.run(state.status, reason, id, version)
    return written.changes === 1
  }

  // 明細と承認の記録は、全部消して入れ直す
  function replaceChildren({ id, items, approvals }: ReportSnapshot) {
    deleteItems.run(id)
    items.forEach((item, seq) => {
      const { date, category, amount, memo } = item
      insertItem.run(id, seq, date, category, amount, memo)
    })
    deleteApprovals.run(id)
    approvals.forEach(({ approverId, role }, seq) => {
      insertApproval.run(id, seq, approverId, role)
    })
  }

  function store(
    report: ExpenseReport,
    alongside?: () => void,
  ): Result<void, 'conflict'> {
    const snapshot = report.snapshot()
    db.exec('BEGIN IMMEDIATE')
    try {
      if (!writeReport(snapshot)) {
        db.exec('ROLLBACK')
        return err('conflict')
      }
      replaceChildren(snapshot)
      // Outbox への書き込みなどを、同じトランザクションに入れる
      alongside?.()
      db.exec('COMMIT')
      return ok(undefined)
    } catch (error) {
      // エラーの種類によっては SQLite が先に取り消しているので、確かめる
      if (db.isTransaction) db.exec('ROLLBACK')
      throw error
    }
  }

  return {
    nextId: () => Promise.resolve(reportId(randomUUID())),
    findById: (id) => Promise.try(() => load(id)),
    findAll: () =>
      Promise.try(() =>
        selectIds.all().map((row) => load(reportId(String(row.id)))!),
      ),
    findByApplicant: (applicantId) =>
      Promise.try(() =>
        selectIdsOf
          .all(applicantId)
          .map((row) => load(reportId(String(row.id)))!),
      ),
    save: (report, alongside) => Promise.try(() => store(report, alongside)),
  }
}
