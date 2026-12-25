import {
  ExpenseItem,
  type ExpenseItemData,
} from '../domain/model/expense-item.js'
import {
  ExpenseReport,
  type Actor,
  type Failure,
  type ReportChange,
  type Status,
} from '../domain/model/expense-report.js'
import type { EmployeeId, ReportId } from '../domain/model/ids.js'
import { err, ok, type Result } from '../domain/model/result.js'
import type { Notifier, ReportRepository } from '../domain/services/ports.js'

export { isCategory } from '../domain/model/expense-item.js'
export type { ExpenseItemData } from '../domain/model/expense-item.js'
export type { Actor, Failure, Status } from '../domain/model/expense-report.js'
export { employeeId, reportId } from '../domain/model/ids.js'

export type ServiceFailure = Failure | 'conflict'

export type ReportSummary = {
  id: ReportId
  applicantId: EmployeeId
  status: Status
  total: number
}

export function createReportService(
  reports: ReportRepository,
  notifier: Notifier,
) {
  async function createDraft(actor: Actor): Promise<{ id: ReportId }> {
    const report = ExpenseReport.create(await reports.nextId(), actor.userId)
    const saved = await reports.save(report)
    if (!saved.ok) throw new Error(`申請の ID が重複しました: ${report.id}`)
    return { id: report.id }
  }

  async function addItem(
    id: ReportId,
    actor: Actor,
    input: ExpenseItemData | undefined,
  ): Promise<Result<{ count: number }, ServiceFailure>> {
    const report = await reports.findById(id)
    if (!report) return err('not_found')

    // 値オブジェクトにできない入力は、申請に渡さない
    const item = input && ExpenseItem.create(input)
    const result = report.addItem(actor, item?.ok ? item.value : undefined)
    if (!result.ok) return result

    const saved = await reports.save(report)
    return saved.ok ? result : saved
  }

  async function change(
    id: ReportId,
    apply: (report: ExpenseReport) => Result<ReportChange, Failure>,
  ): Promise<Result<{ status: Status }, ServiceFailure>> {
    const report = await reports.findById(id)
    if (!report) return err('not_found')

    const result = apply(report)
    if (!result.ok) return result

    const saved = await reports.save(report)
    if (!saved.ok) return saved
    const { status, notice } = result.value
    if (notice) notifier.send(notice.to, notice.message)
    return ok({ status })
  }

  async function list(): Promise<ReportSummary[]> {
    return (await reports.findAll()).map((report) => ({
      id: report.id,
      applicantId: report.applicantId,
      status: report.status,
      total: report.total.yen,
    }))
  }

  return {
    createDraft,
    addItem,
    submit: (id: ReportId, actor: Actor) =>
      change(id, (report) => report.submit(actor)),
    approve: (id: ReportId, actor: Actor) =>
      change(id, (report) => report.approve(actor)),
    reject: (id: ReportId, actor: Actor, reason: string) =>
      change(id, (report) => report.reject(actor, reason)),
    reopen: (id: ReportId, actor: Actor) =>
      change(id, (report) => report.reopen(actor)),
    pay: (id: ReportId, actor: Actor) =>
      change(id, (report) => report.pay(actor)),
    list,
  }
}

export type ReportService = ReturnType<typeof createReportService>
