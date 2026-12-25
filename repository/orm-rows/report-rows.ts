// ORM が返す行の形を、手で書いた型で表す。ORM の実物は入れていない
import type { ExpenseItemData } from '../src/domain/model/expense-item.js'
import {
  ExpenseReport,
  type Approval,
} from '../src/domain/model/expense-report.js'
import { employeeId, reportId } from '../src/domain/model/ids.js'

export type ReportRow = {
  id: string
  applicant_id: string
  // 差し戻しは理由の列も要るので、この例では省いている
  status: 'draft' | 'submitted' | 'awaiting_accounting' | 'approved' | 'paid'
  version: number
}

// 行をそのまま返す。呼ぶ側が、列の名前と状態の文字列を知ることになる
export const findRow = (rows: ReportRow[], id: string) =>
  rows.find((row) => row.id === id)

// 行を集約に詰め替えて返す。列の名前を知るのはここだけ
export function toReport(
  row: ReportRow,
  items: ExpenseItemData[],
  approvals: Approval[],
): ExpenseReport {
  return ExpenseReport.reconstruct({
    id: reportId(row.id),
    applicantId: employeeId(row.applicant_id),
    state: { status: row.status },
    items,
    approvals,
    version: row.version,
  })
}
