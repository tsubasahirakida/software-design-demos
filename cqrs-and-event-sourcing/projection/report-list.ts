// 出来事で更新する読み取り用のテーブル。一覧に要る形を、そのまま持つ
import type { DatabaseSync } from 'node:sqlite'
import type { DomainEvent } from '../src/domain/model/events.js'

const STATUS_AFTER = {
  ReportSubmitted: 'submitted',
  ReportForwardedToAccounting: 'awaiting_accounting',
  ReportApproved: 'approved',
  ReportRejected: 'rejected',
  ReportPaid: 'paid',
} as const satisfies Record<DomainEvent['type'], string>

export function createReportList(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS report_list (
      report_id TEXT PRIMARY KEY, applicant_id TEXT NOT NULL,
      status TEXT NOT NULL, total INTEGER NOT NULL,
      submitted_at TEXT, approved_at TEXT
    )
  `)

  return {
    apply(event: DomainEvent) {
      db.prepare(
        `INSERT INTO report_list VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (report_id) DO UPDATE SET
           status = excluded.status, total = excluded.total,
           submitted_at = COALESCE(excluded.submitted_at, submitted_at),
           approved_at = COALESCE(excluded.approved_at, approved_at)`,
      ).run(
        event.reportId,
        event.applicantId,
        STATUS_AFTER[event.type],
        event.amountYen,
        event.type === 'ReportSubmitted' ? event.occurredAt : null,
        event.type === 'ReportApproved' ? event.occurredAt : null,
      )
    },

    // 出来事を保存していないので、作り直すときに読めるのは今の状態だけ
    rebuildFromState() {
      db.exec(`
        INSERT INTO report_list (report_id, applicant_id, status, total)
        SELECT r.id, r.applicant_id, r.status, SUM(i.amount)
        FROM reports r JOIN report_items i ON i.report_id = r.id
        WHERE r.status <> 'draft' GROUP BY r.id
      `)
    },

    clear: () => db.exec('DELETE FROM report_list'),
    rows: () => db.prepare('SELECT * FROM report_list').all(),
  }
}
