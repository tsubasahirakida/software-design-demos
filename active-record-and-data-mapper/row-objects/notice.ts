import {
  ExpenseReport,
  type ExpenseItem,
} from '../data-mapper/expense-report.js'
import { stateFromRow } from '../data-mapper/report-mapper.js'

// ORM が返す行に似せた形。特定のライブラリの型ではなく、手書きの型
export type ReportRow = {
  id: string
  applicant_id: string
  status: string
  rejection_reason: string | null
}

// 行をそのまま業務のコードで読む
export function noticeFromRow(row: ReportRow): string | undefined {
  if (row.status !== 'rejected') return undefined
  return `申請 ${row.id} が差し戻されました（${row.rejection_reason}）`
}

// 行を知るのは詰め替えだけ
export function toExpenseReport(
  row: ReportRow,
  items: ExpenseItem[],
): ExpenseReport {
  return ExpenseReport.reconstruct({
    id: row.id,
    applicantId: row.applicant_id,
    state: stateFromRow(row.id, row.status, row.rejection_reason),
    items,
  })
}

export function noticeFromReport(report: ExpenseReport): string | undefined {
  const { id, state } = report.snapshot()
  if (state.status !== 'rejected') return undefined
  return `申請 ${id} が差し戻されました（${state.reason}）`
}
