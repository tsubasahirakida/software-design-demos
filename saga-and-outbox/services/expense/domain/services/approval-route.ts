import type { ApprovalRoute } from '../model/approval-route.js'
import { ApprovalThreshold } from '../model/approval-threshold.js'
import type { ExpenseReport } from '../model/expense-report.js'
import type { EmployeeId } from '../model/ids.js'

// 経理の承認が要るかの決め方。差し替えられるようにする（Strategy）
export type AccountingPolicy = (report: ExpenseReport) => boolean

export const byAmount: AccountingPolicy = (report) =>
  ApprovalThreshold.accounting.isReachedBy(report.total)

// 承認の経路を決める。状態を持たず、引数と戻り値だけで完結する
export function approvalRoute(
  report: ExpenseReport,
  supervisorId: EmployeeId | undefined,
  needsAccounting: AccountingPolicy = byAmount,
): ApprovalRoute {
  return { supervisorId, needsAccounting: needsAccounting(report) }
}
