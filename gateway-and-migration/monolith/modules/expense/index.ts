// 経費申請モジュール。公開 API は、このファイルが export するものだけ
import type { DatabaseSync } from 'node:sqlite'
import type { Hono } from 'hono'
import type { OrganizationApi } from '../organization/index.js'
import { createAuditLog } from './application/audit-log.js'
import { createNotifications } from './application/notify.js'
import { createReportService } from './application/report-service.js'
import { reportId } from './domain/model/ids.js'
import type { Clock, Notifier } from './domain/services/ports.js'
import { createDispatcher } from './infrastructure/dispatcher.js'
import { createSupervisorDirectory } from './infrastructure/organization.js'
import { createSqliteQueries } from './infrastructure/sqlite-queries.js'
import { createSqliteReports } from './infrastructure/sqlite-reports.js'
import { createApp } from './presentation/app.js'
import { toPublished, type PublishedReportApproved } from './published.js'

export type { PublishedReportApproved }

export type ExpenseDependencies = {
  db: DatabaseSync
  organization: OrganizationApi
  notifier: Notifier
  // 監査の記録の書き出し先
  audit: (line: string) => void
  clock?: Clock
  // 承認の知らせを、申請の保存と同じトランザクションで残す（Outbox 用）
  recordApproved?: (event: PublishedReportApproved) => void
}

export type ExpenseModule = {
  routes: Hono
  // 承認されたことを、外へ出す形で受け取る
  onReportApproved(
    handler: (event: PublishedReportApproved) => void | Promise<void>,
  ): void
  // 支払いが済んだという知らせを受ける
  markAsPaid(reportId: string): Promise<void>
}

export function createExpenseModule({
  db,
  organization,
  notifier,
  audit,
  clock = () => new Date(),
  recordApproved,
}: ExpenseDependencies): ExpenseModule {
  const events = createDispatcher()
  // 書く側と読む側は、同じ DB を使う
  const reports = createSqliteReports(db)
  const queries = createSqliteQueries(db, (ids) => organization.namesOf(ids))
  const service = createReportService(
    reports,
    createSupervisorDirectory(organization),
    events,
    clock,
    (happened) => {
      for (const e of happened) {
        if (e.type === 'ReportApproved') recordApproved?.(toPublished(e))
      }
    },
  )

  const notify = createNotifications(notifier)
  events.subscribe('ReportSubmitted', notify.submitted)
  events.subscribe('ReportForwardedToAccounting', notify.forwarded)
  events.subscribe('ReportApproved', notify.approved)
  events.subscribe('ReportRejected', notify.rejected)
  events.subscribe('ReportPaid', notify.paid)

  // 監査は経費申請の中の受け手なので、内部の出来事をそのまま読む
  const record = createAuditLog(audit)
  events.subscribe('ReportSubmitted', record)
  events.subscribe('ReportForwardedToAccounting', record)
  events.subscribe('ReportApproved', record)
  events.subscribe('ReportRejected', record)
  events.subscribe('ReportPaid', record)

  return {
    routes: createApp(service, queries),
    onReportApproved(handler) {
      // 内部の出来事は出さない。詰め替えてから渡す
      events.subscribe('ReportApproved', (e) => handler(toPublished(e)))
    },
    async markAsPaid(id) {
      const result = await service.markAsPaid(reportId(id))
      if (!result.ok) throw new Error(`支払い済みにできません: ${result.error}`)
    },
  }
}
